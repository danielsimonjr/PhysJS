// Optional FMI 3 ABI adapter for a trusted local Node worker on glibc Linux.
// No physics runs here. The worker owns all simulation state and validation.
#define _GNU_SOURCE
#include <errno.h>
#include <math.h>
#include <spawn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>
#include <fmi3Functions.h>

enum { LIMIT = 64 * 1024 * 1024 };
typedef struct { pid_t pid; int fd; } Host;
typedef struct { uint32_t length; unsigned char data[]; } State;

static int transfer(int fd, const void *buffer, size_t size, int writing) {
    size_t n = 0;
    while (n < size) {
        ssize_t k = writing
            ? send(fd, (const char *)buffer + n, size - n, MSG_NOSIGNAL)
            : recv(fd, (char *)buffer + n, size - n, 0);
        if (k < 0 && errno == EINTR) continue;
        if (k <= 0) return 0;
        n += (size_t)k;
    }
    return 1;
}

// Little-endian request [code, byte count, payload] and reply [error, byte count, payload].
// A transport failure invalidates the socket so subsequent calls cannot read a partial reply.
static fmi3Status call(Host *h, uint32_t code, const void *a, size_t na, const void *b, size_t nb,
                       void *result, size_t expected, fmi3FMUState *save) {
    if (!h || h->fd < 0 || na > LIMIT || nb > LIMIT - na || (na && !a) || (nb && !b)
        || (expected && !result)) return fmi3Error;
    uint32_t msg[2] = {code, (uint32_t)(na + nb)};
    if (!transfer(h->fd, msg, sizeof msg, 1) || !transfer(h->fd, a, na, 1)
        || !transfer(h->fd, b, nb, 1) || !transfer(h->fd, msg, sizeof msg, 0)) goto failed;
    if (msg[0] && !msg[1]) return fmi3Error;
    if (msg[0] || msg[1] > LIMIT) goto failed;
    if (save) {
        State *s = malloc(sizeof(State) + msg[1]);
        if (!s) goto failed;
        s->length = msg[1];
        if (!transfer(h->fd, s->data, s->length, 0)) {
            free(s);
            goto failed;
        }
        free(*save);
        *save = s;
    } else if (msg[1] != expected || !transfer(h->fd, result, expected, 0)) goto failed;
    return fmi3OK;
failed:
    close(h->fd);
    h->fd = -1;
    return fmi3Fatal;
}

static fmi3Status command(Host *h, uint32_t code, const void *data, size_t size) {
    return call(h, code, data, size, NULL, 0, NULL, 0, NULL);
}

const char *fmi3GetVersion(void) { return "3.0"; }

void fmi3FreeInstance(fmi3Instance instance) {
    Host *h = instance;
    if (!h) return;
    if (h->fd >= 0) close(h->fd);
    while (waitpid(h->pid, NULL, 0) < 0 && errno == EINTR) {}
    free(h);
}

static fmi3Instance launch(fmi3String name, fmi3String token, fmi3String path, uint32_t handshake) {
    if (!name || !*name || !token || !path || *path != '/') return NULL;
    int pair[2];
    if (socketpair(AF_UNIX, SOCK_STREAM | SOCK_CLOEXEC, 0, pair)) return NULL;
    Host *h = malloc(sizeof *h);
    char *script = NULL;
    posix_spawn_file_actions_t files;
    if (!h || asprintf(&script, "%s/worker.mjs", path) < 0
        || posix_spawn_file_actions_init(&files)) goto failed;
    char *argv[] = {"node", "--", script, NULL};
    int error = posix_spawn_file_actions_adddup2(&files, pair[1], 3)
        || posix_spawn_file_actions_addclosefrom_np(&files, 4)
        || posix_spawnp(&h->pid, "node", &files, NULL, argv, environ);
    posix_spawn_file_actions_destroy(&files);
    if (error) goto failed;
    free(script);
    close(pair[1]);
    h->fd = pair[0];
    if (command(h, handshake, token, strlen(token)) != fmi3OK) {
        fmi3FreeInstance(h);
        return NULL;
    }
    return h;
failed:
    free(h);
    free(script);
    close(pair[0]);
    close(pair[1]);
    return NULL;
}

fmi3Instance fmi3InstantiateCoSimulation(
    fmi3String name, fmi3String token, fmi3String path, fmi3Boolean visible,
    fmi3Boolean logging, fmi3Boolean events, fmi3Boolean earlyReturn,
    const fmi3ValueReference variables[], size_t count, fmi3InstanceEnvironment env,
    fmi3LogMessageCallback log, fmi3IntermediateUpdateCallback update) {
    if (events || count) return NULL;
    return launch(name, token, path, 0);
}

fmi3Instance fmi3InstantiateModelExchange(fmi3String name, fmi3String token, fmi3String path,
    fmi3Boolean visible, fmi3Boolean logging, fmi3InstanceEnvironment env, fmi3LogMessageCallback log) {
    return launch(name, token, path, 20);
}

fmi3Status fmi3EnterEventMode(fmi3Instance h) { return command(h, 10, NULL, 0); }
fmi3Status fmi3UpdateDiscreteStates(fmi3Instance h, fmi3Boolean *again, fmi3Boolean *terminate,
    fmi3Boolean *nominals, fmi3Boolean *changed, fmi3Boolean *scheduled, fmi3Float64 *next) {
    if (!again || !terminate || !nominals || !changed || !scheduled || !next) return fmi3Error;
    *again = *terminate = *nominals = *changed = *scheduled = fmi3False;
    *next = 0;
    return command(h, 11, NULL, 0);
}
fmi3Status fmi3EnterContinuousTimeMode(fmi3Instance h) { return command(h, 12, NULL, 0); }
fmi3Status fmi3CompletedIntegratorStep(fmi3Instance h, fmi3Boolean noRestore,
    fmi3Boolean *event, fmi3Boolean *terminate) {
    if (!event || !terminate) return fmi3Error;
    *event = *terminate = fmi3False;
    return command(h, 13, &noRestore, sizeof noRestore);
}
fmi3Status fmi3SetTime(fmi3Instance h, fmi3Float64 t) { return command(h, 14, &t, sizeof t); }
fmi3Status fmi3SetContinuousStates(fmi3Instance h, const fmi3Float64 x[], size_t n) {
    if (n > LIMIT / 8) return fmi3Error;
    return command(h, 15, x, 8*n);
}

static fmi3Status vector(fmi3Instance h, uint32_t code, fmi3Float64 out[], size_t n) {
    if (n > LIMIT / 8) return fmi3Error;
    uint32_t count = (uint32_t)n;
    return call(h, code, &count, sizeof count, NULL, 0, out, 8*n, NULL);
}
fmi3Status fmi3GetContinuousStates(fmi3Instance h, fmi3Float64 out[], size_t n) {
    return vector(h, 16, out, n);
}
fmi3Status fmi3GetContinuousStateDerivatives(fmi3Instance h, fmi3Float64 out[], size_t n) {
    return vector(h, 17, out, n);
}
fmi3Status fmi3GetEventIndicators(fmi3Instance h, fmi3Float64 out[], size_t n) {
    return vector(h, 18, out, n);
}
fmi3Status fmi3GetNumberOfContinuousStates(fmi3Instance h, size_t *n) {
    if (!n) return fmi3Error;
    uint32_t count = 0;
    fmi3Status status = call(h, 19, NULL, 0, NULL, 0, &count, sizeof count, NULL);
    if (status == fmi3OK) *n = count;
    return status;
}
fmi3Status fmi3GetNumberOfEventIndicators(fmi3Instance h, size_t *n) {
    if (!n) return fmi3Error;
    size_t unused;
    fmi3Status status = fmi3GetNumberOfContinuousStates(h, &unused);
    if (status == fmi3OK) *n = 0;
    return status;
}
fmi3Status fmi3GetNominalsOfContinuousStates(fmi3Instance h, fmi3Float64 out[], size_t n) {
    size_t count;
    if (!out || fmi3GetNumberOfContinuousStates(h, &count) != fmi3OK || count != n)
        return fmi3Error;
    for (size_t i = 0; i < n; i++) out[i] = 1;
    return fmi3OK;
}

fmi3Status fmi3SetDebugLogging(fmi3Instance h, fmi3Boolean on, size_t count,
                               const fmi3String categories[]) {
    return h && !count ? fmi3OK : fmi3Error;
}
fmi3Status fmi3EnterInitializationMode(fmi3Instance h, fmi3Boolean hasTol, fmi3Float64 tol,
                                       fmi3Float64 t, fmi3Boolean hasStop, fmi3Float64 stop) {
    if ((hasTol && !isfinite(tol)) || (hasStop && !isfinite(stop))) return fmi3Error;
    double values[] = {t, hasTol ? tol : NAN, hasStop ? stop : NAN};
    return command(h, 1, values, sizeof values);
}
fmi3Status fmi3ExitInitializationMode(fmi3Instance h) { return command(h, 2, NULL, 0); }
fmi3Status fmi3Terminate(fmi3Instance h) { return command(h, 3, NULL, 0); }
fmi3Status fmi3Reset(fmi3Instance h) { return command(h, 4, NULL, 0); }
fmi3Status fmi3GetFloat64(fmi3Instance h, const fmi3ValueReference refs[], size_t n,
                          fmi3Float64 values[], size_t count) {
    if (n != count || n > LIMIT / 8) return fmi3Error;
    return call(h, 5, refs, 4*n, NULL, 0, values, 8*n, NULL);
}
fmi3Status fmi3SetFloat64(fmi3Instance h, const fmi3ValueReference refs[], size_t n,
                          const fmi3Float64 values[], size_t count) {
    if (n != count || n > LIMIT / 12) return fmi3Error;
    return call(h, 6, values, 8*n, refs, 4*n, NULL, 0, NULL);
}
fmi3Status fmi3DoStep(fmi3Instance h, fmi3Float64 t, fmi3Float64 dt, fmi3Boolean noRestore,
                      fmi3Boolean *event, fmi3Boolean *terminate, fmi3Boolean *early,
                      fmi3Float64 *last) {
    if (!event || !terminate || !early || !last) return fmi3Error;
    double values[] = {t, dt, noRestore};
    *event = *terminate = *early = fmi3False;
    *last = t;
    return call(h, 7, values, sizeof values, NULL, 0, last, sizeof *last, NULL);
}

fmi3Status fmi3GetFMUState(fmi3Instance h, fmi3FMUState *out) {
    if (!out) return fmi3Error;
    return call(h, 8, NULL, 0, NULL, 0, NULL, 0, out);
}
fmi3Status fmi3SetFMUState(fmi3Instance h, fmi3FMUState state) {
    State *s = state;
    return s ? command(h, 9, s->data, s->length) : fmi3Error;
}
fmi3Status fmi3FreeFMUState(fmi3Instance h, fmi3FMUState *out) {
    if (!h || !out) return fmi3Error;
    free(*out);
    *out = NULL;
    return fmi3OK;
}
fmi3Status fmi3SerializedFMUStateSize(fmi3Instance h, fmi3FMUState state, size_t *size) {
    if (!h || !state || !size) return fmi3Error;
    *size = ((State *)state)->length;
    return fmi3OK;
}
fmi3Status fmi3SerializeFMUState(fmi3Instance h, fmi3FMUState state, fmi3Byte bytes[], size_t size) {
    State *s = state;
    if (!h || !s || !bytes || size != s->length) return fmi3Error;
    memcpy(bytes, s->data, size);
    return fmi3OK;
}
fmi3Status fmi3DeserializeFMUState(fmi3Instance h, const fmi3Byte bytes[], size_t size,
                                  fmi3FMUState *out) {
    if (!h || !out || !bytes || !size || size > LIMIT) return fmi3Error;
    State *s = malloc(sizeof(State) + size);
    if (!s) return fmi3Error;
    s->length = (uint32_t)size;
    memcpy(s->data, bytes, size);
    free(*out);
    *out = s;
    return fmi3OK;
}

// Generate the remaining ABI entry points from the FMI header at packaging time.
#include "unsupported.inc"
