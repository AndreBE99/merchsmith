#!/usr/bin/env python3
"""Run a heavy command (tests, tsc, build) without saturating the Mac (macOS only).

  scripts/heavy-run.py [--dedicated] [--cwd merchsmith-backend] -- npx jest --shard=1/6

Checks memory before starting, watches it every second and stops only the command it started if memory runs out.
--dedicated uses more test workers (MERCHSMITH_DEDICATED=1, read by the test configs). Agents need the user's OK for it.
Exit codes: the command's own, 75 = not started (low memory), 137 = stopped (low memory).
"""
import argparse, os, signal, subprocess, sys, time

# % of memory available needed to start / below which the command is stopped
LIMITS = {False: (40, 20), True: (55, 15)}
GRACE = 5  # seconds in a row below the limit before stopping


def memory():
    out = subprocess.check_output(['sysctl', '-n', 'kern.memorystatus_vm_pressure_level', 'kern.memorystatus_level'])
    return [int(x) for x in out.split()]  # pressure (1 normal, 2 warning, 4 critical), % available


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--dedicated', action='store_true')
    ap.add_argument('--cwd', default='.')
    ap.add_argument('cmd', nargs=argparse.REMAINDER)
    args = ap.parse_args()
    cmd = args.cmd[1:] if args.cmd[:1] == ['--'] else args.cmd
    if not cmd:
        ap.error('missing command')

    start_at, stop_at = LIMITS[args.dedicated]
    mode = 'dedicated' if args.dedicated else 'normal'
    pressure, free = memory()
    if pressure > 1 or free < start_at:
        print(f'[heavy-run] not started: {free}% available, pressure {pressure} ({mode} needs {start_at}%, pressure 1)', file=sys.stderr)
        return 75

    env = {k: v for k, v in os.environ.items() if k != 'MERCHSMITH_DEDICATED'}
    if args.dedicated:
        env['MERCHSMITH_DEDICATED'] = '1'
    began, lowest, low_for, stopped = time.time(), free, 0, False
    child = subprocess.Popen(cmd, cwd=args.cwd, env=env, start_new_session=True)

    def stop(*_):
        for sig, wait in ((signal.SIGTERM, 5), (signal.SIGKILL, 5)):
            try:
                os.killpg(child.pid, sig)
                child.wait(wait)
            except (ProcessLookupError, subprocess.TimeoutExpired):
                pass

    def interrupted(*_):
        stop()
        sys.exit(130)

    signal.signal(signal.SIGTERM, interrupted)
    signal.signal(signal.SIGINT, interrupted)
    while child.poll() is None:
        time.sleep(1)
        pressure, free = memory()
        lowest = min(lowest, free)
        low_for = low_for + 1 if pressure > 1 or free < stop_at else 0
        if pressure >= 4 or low_for >= GRACE:
            stopped = True
            stop()
            break
    print(f'[heavy-run] {mode}, {time.time() - began:.0f}s, lowest available {lowest}%' + (' - STOPPED: low memory' if stopped else ''), file=sys.stderr)
    return 137 if stopped else child.returncode


sys.exit(main())
