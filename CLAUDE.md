# CLAUDE.md - Nachos for Java

## Project Overview

Nachos (Not Another Completely Heuristic Operating System) is an educational operating system simulator written in Java. Originally developed at UC Berkeley, this is the SJTU (Shanghai Jiao Tong University) fork. Students implement OS kernel functionality progressively across five projects:

- **Project 1** - Thread management and synchronization
- **Project 2** - User programs and system calls
- **Project 3** - Virtual memory with TLB
- **Project 4** - Networking (optional)
- **Project 5** - Filesystem (optional)

## Repository Structure

```
nachos/
└── nachos-framework-master/
    ├── nachos-sjtu/                # Main Nachos Java source tree
    │   ├── README                  # Original Berkeley README with full docs
    │   ├── conf/                   # Runtime configuration files
    │   │   ├── proj1.conf          # Threads only (no processor/console)
    │   │   ├── proj2.conf          # User programs (processor + page table)
    │   │   ├── proj3.conf          # Virtual memory (TLB, 16 phys pages)
    │   │   └── proj5.conf          # Filesystem (real disk + filesystem)
    │   ├── doc/                    # Documentation (javadoc output)
    │   └── src/nachos/             # Java source code (8 packages)
    │       ├── ag/                 # AutoGrader framework
    │       ├── filesys/            # Filesystem implementation
    │       ├── machine/            # Hardware simulation (DO NOT MODIFY)
    │       ├── network/            # Networking support
    │       ├── security/           # Security manager (DO NOT MODIFY)
    │       ├── threads/            # Thread management & synchronization
    │       ├── userprog/           # User process execution & syscalls
    │       └── vm/                 # Virtual memory with TLB
    └── test/                       # MIPS C test programs
        ├── Makefile                # Cross-compiler build for MIPS targets
        ├── *.c                     # Test program sources
        ├── *.coff                  # Pre-compiled MIPS executables
        ├── start.s                 # MIPS assembly startup code
        ├── syscall.h               # System call definitions
        ├── libnachos.a             # MIPS standard library archive
        └── script                  # Linker script
```

## Source Packages

| Package | Key Files | Purpose |
|---------|-----------|---------|
| `nachos.machine` | `Machine.java`, `Processor.java`, `Lib.java`, `Config.java`, `TCB.java` | Hardware simulation layer. **Protected — do not modify.** |
| `nachos.security` | `NachosSecurityManager.java`, `Privilege.java` | OS security sandbox. **Protected — do not modify.** |
| `nachos.threads` | `KThread.java`, `Scheduler.java`, `Lock.java`, `Semaphore.java`, `Condition.java`, `Alarm.java` | Thread management, scheduling (RoundRobin, Priority, Lottery), synchronization primitives |
| `nachos.userprog` | `UserProcess.java`, `UserKernel.java`, `UThread.java`, `SynchConsole.java` | User program loading, syscall handling, memory management |
| `nachos.vm` | `VMKernel.java`, `VMProcess.java` | Virtual memory with TLB-based address translation |
| `nachos.filesys` | `FilesysKernel.java`, `RealFileSystem.java`, `INode.java`, `FreeList.java` | On-disk filesystem with inodes and directories |
| `nachos.network` | `NetKernel.java`, `NetProcess.java`, `PostOffice.java` | Network communication and reliable message delivery |
| `nachos.ag` | `AutoGrader.java`, `BoatGrader.java` | Automated grading framework |

## Kernel Hierarchy

The kernels form an inheritance chain, each adding capabilities:

```
Kernel (abstract, in machine/)
  └── ThreadedKernel (threads/) — scheduling, synchronization
        └── UserKernel (userprog/) — user processes, syscalls, physical memory
              ├── VMKernel (vm/) — TLB, virtual memory, page replacement
              │     └── FilesysKernel (filesys/) — on-disk filesystem
              └── NetKernel (network/) — network communication
```

Which kernel loads is determined by the `Kernel.kernel` key in the `.conf` file.

## Build & Run

### Prerequisites
- JDK 1.5+ (standard `javac`)
- GNU Make (`gmake` on some systems, `make` on Linux)
- MIPS cross-compiler toolchain (for test programs in Project 2+)

### Building the Java kernel
```bash
cd nachos-framework-master/nachos-sjtu/
# Build from a project directory (e.g., proj1/)
gmake
```

### Building MIPS test programs
```bash
cd nachos-framework-master/test/
gmake          # Builds all .c files into .coff MIPS executables
gmake clean    # Remove compiled artifacts
```

The cross-compiler toolchain is at `../mips-x86.linux-xgcc/` (set via `ARCHDIR`).

### Running Nachos
```bash
# From the project directory containing nachos.conf:
nachos                          # Run with default config
nachos -d <flags>               # Enable debug output
nachos -x <program.coff>        # Run a specific user program
nachos -s <seed>                # Set random seed for reproducibility
nachos -[] <config file>        # Use alternate config file
nachos -- <grader class>        # Use custom autograder
nachos -# <grader args>         # Pass arguments to autograder
```

### Debug flags
| Flag | Description |
|------|-------------|
| `c` | COFF loader info |
| `i` | HW interrupt controller |
| `p` | Processor info |
| `m` | Disassembly |
| `M` | Extended disassembly |
| `t` | Thread info |
| `a` | Process info |

Example: `nachos -d tc` enables thread and COFF debug output.

## Configuration Files

Each project uses a `.conf` file (`conf/proj{1,2,3,5}.conf`) with key=value pairs:

| Key | Values | Notes |
|-----|--------|-------|
| `Machine.stubFileSystem` | true/false | Stub FS provides direct test/ access |
| `Machine.processor` | true/false | Enable MIPS processor simulation |
| `Machine.console` | true/false | Enable console I/O |
| `Machine.networkLink` | true/false | Enable network simulation |
| `Processor.usingTLB` | true/false | false = page table, true = TLB (4 entries) |
| `Processor.numPhysPages` | integer | Physical memory pages (1KB each), typically 64 or 16 |
| `Kernel.kernel` | class name | Which kernel to load |
| `Kernel.processClassName` | class name | Process class for dynamic loading |
| `ThreadedKernel.scheduler` | class name | Scheduler implementation |
| `Kernel.shellProgram` | filename | Default program to run (e.g., `sh.coff`) |

## Coding Conventions

- **Java style**: CamelCase for classes, camelCase for methods/variables
- **Assertions**: Use `Lib.assertTrue()` extensively for invariant checking
- **Interrupt management**: Disable/restore interrupts for critical sections:
  ```java
  boolean intStatus = Machine.interrupt().disable();
  // ... critical section ...
  Machine.interrupt().restore(intStatus);
  ```
- **Dynamic class loading**: Classes are instantiated from config via `Lib.constructObject()`
- **Protected machine code**: Files in `machine/` and `security/` are marked with comments like `// PART OF THE MACHINE SIMULATION. DO NOT CHANGE.` and must not be modified
- **Javadoc**: Public APIs use Javadoc comments with `<tt>`, `<p>`, `<blockquote>` formatting

## Key Design Patterns

- **Template Method**: `Kernel` abstract class extended by project-specific kernels
- **Factory Pattern**: `UserProcess.newUserProcess()` dynamically instantiates the configured process class
- **Privilege Separation**: `NachosSecurityManager` enforces isolation between simulated OS and real JVM
- **Layered Architecture**: Each project extends the previous (ThreadedKernel -> UserKernel -> VMKernel)

## Important Constraints for AI Assistants

1. **Do not modify `machine/` or `security/` packages** — these simulate hardware and are protected
2. **Each project builds on the previous** — changes must be backwards-compatible within the kernel hierarchy
3. **Thread safety matters** — interrupt disable/restore is the primary synchronization mechanism in kernel code
4. **No external dependencies** — the project uses only standard Java libraries
5. **Configuration-driven behavior** — runtime behavior depends on `.conf` files, not compile-time switches
6. **MIPS user programs** are separate from the Java kernel — they compile to `.coff` format via cross-compiler
7. **`Lib.assertTrue()`** is preferred over Java's `assert` for runtime checks
8. **`CLASSPATH`** must be set to `.` for class loading to work correctly
