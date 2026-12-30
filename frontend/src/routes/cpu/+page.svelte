<script lang="ts">
    import { runCPUScheduling } from '#lib/api/cpu.ts';

    import type {
        Algorithm,
        Process,
        CPUResponse
    } from '#lib/types/cpu.ts';

    // --------------------------------------------------
    // ALGORITHM CONFIGURATION
    // --------------------------------------------------

    const algorithms: {
        id: Algorithm;
        name: string;
        shortName: string;
        description: string;
    }[] = [
        {
            id: 'fcfs',
            name: 'First Come First Serve',
            shortName: 'FCFS',
            description: 'Processes execute in order of arrival.'
        },
        {
            id: 'sjf',
            name: 'Shortest Job First',
            shortName: 'SJF',
            description: 'The process with the shortest burst time executes first.'
        },
        {
            id: 'srtf',
            name: 'Shortest Remaining Time First',
            shortName: 'SRTF',
            description: 'The process with the shortest remaining time gets the CPU.'
        },
        {
            id: 'priority',
            name: 'Priority Scheduling',
            shortName: 'Priority',
            description: 'Processes execute according to priority. Smaller number means higher priority.'
        },
        {
            id: 'round-robin',
            name: 'Round Robin',
            shortName: 'RR',
            description: 'Each process gets a fixed time quantum.'
        }
    ];


    // --------------------------------------------------
    // STATE
    // --------------------------------------------------

    let selectedAlgorithm = $state<Algorithm>('fcfs');

    let processes = $state<Process[]>([
        {
            id: 'P1',
            arrival: 0,
            burst: 5,
            priority: 2
        },
        {
            id: 'P2',
            arrival: 1,
            burst: 3,
            priority: 1
        },
        {
            id: 'P3',
            arrival: 2,
            burst: 8,
            priority: 3
        }
    ]);

    let newArrival = $state(0);
    let newBurst = $state(4);
    let newPriority = $state(1);

    let quantum = $state(2);

    let nextProcessNumber = $state(4);

    let result = $state<CPUResponse | null>(null);

    let loading = $state(false);
    let error = $state('');

    let hasRun = $state(false);


    // --------------------------------------------------
    // DERIVED VALUES
    // --------------------------------------------------

    const selectedAlgorithmDetails = $derived(
        algorithms.find(
            (algorithm) => algorithm.id === selectedAlgorithm
        )!
    );

    const totalBurstTime = $derived(
        processes.reduce(
            (total, process) => total + process.burst,
            0
        )
    );

    const totalProcesses = $derived(processes.length);

    const maxTimelineTime = $derived(
        result && result.timeline.length > 0
            ? Math.max(...result.timeline.map((block) => block.end))
            : 1
    );


    // --------------------------------------------------
    // ADD PROCESS
    // --------------------------------------------------

    function addProcess() {

        if (newArrival < 0 || newBurst <= 0 || newPriority <= 0) {
            error = 'Enter valid process values. Burst time and priority must be greater than zero.';
            return;
        }

        const newProcess: Process = {
            id: `P${nextProcessNumber}`,
            arrival: newArrival,
            burst: newBurst,
            priority: newPriority
        };

        processes = [...processes, newProcess];

        nextProcessNumber += 1;

        newArrival = 0;
        newBurst = 4;
        newPriority = 1;

        result = null;
        hasRun = false;
        error = '';
    }


    // --------------------------------------------------
    // REMOVE PROCESS
    // --------------------------------------------------

    function removeProcess(id: string) {

        processes = processes.filter(
            (process) => process.id !== id
        );

        result = null;
        hasRun = false;
        error = '';
    }


    // --------------------------------------------------
    // RESET PROCESSES
    // --------------------------------------------------

    function resetProcesses() {

        processes = [
            {
                id: 'P1',
                arrival: 0,
                burst: 5,
                priority: 2
            },
            {
                id: 'P2',
                arrival: 1,
                burst: 3,
                priority: 1
            },
            {
                id: 'P3',
                arrival: 2,
                burst: 8,
                priority: 3
            }
        ];

        nextProcessNumber = 4;

        newArrival = 0;
        newBurst = 4;
        newPriority = 1;

        result = null;
        hasRun = false;
        error = '';
    }


    // --------------------------------------------------
    // CHANGE ALGORITHM
    // --------------------------------------------------

    function changeAlgorithm(algorithm: Algorithm) {

        selectedAlgorithm = algorithm;

        result = null;
        hasRun = false;
        error = '';
    }


    // --------------------------------------------------
    // RUN SIMULATION
    // --------------------------------------------------

    async function runSimulation() {

        error = '';

        if (processes.length === 0) {
            error = 'Add at least one process before running the simulation.';
            return;
        }

        if (processes.some(
            (process) =>
                !Number.isInteger(process.arrival) ||
                !Number.isInteger(process.burst) ||
                !Number.isInteger(process.priority) ||
                process.arrival < 0 ||
                process.burst <= 0 ||
                process.priority <= 0
        )) {
            error = 'Please enter valid process values.';
            return;
        }

        if (
            selectedAlgorithm === 'round-robin' &&
            (!Number.isInteger(quantum) || quantum <= 0)
        ) {
            error = 'Time quantum must be a positive integer.';
            return;
        }

        loading = true;

        result = null;
        hasRun = false;

        try {

            const response = await runCPUScheduling(
                selectedAlgorithm,
                processes,
                quantum
            );

            result = response;

            hasRun = true;

        } catch (err) {

            error = err instanceof Error
                ? err.message
                : 'Something went wrong while running the simulation.';

        } finally {

            loading = false;

        }
    }


    // --------------------------------------------------
    // FORMATTING
    // --------------------------------------------------

    function formatTime(value: number | undefined) {

        if (value === undefined) {
            return '—';
        }

        return Number.isInteger(value)
            ? value.toString()
            : value.toFixed(2);
    }


    function getTimelineWidth(start: number, end: number) {

        if (maxTimelineTime <= 0) {
            return 0;
        }

        return ((end - start) / maxTimelineTime) * 100;
    }


    function getTimelineColor(process: string) {

        if (process === 'IDLE') {
            return 'bg-slate-700';
        }

        const colors = [
            'bg-cyan-500',
            'bg-violet-500',
            'bg-emerald-500',
            'bg-amber-500',
            'bg-pink-500',
            'bg-blue-500',
            'bg-orange-500'
        ];

        const processNumber = Number(
            process.replace('P', '')
        );

        return colors[
            (processNumber - 1) % colors.length
        ];
    }


    function getTimelineTextColor(process: string) {

        return process === 'IDLE'
            ? 'text-slate-400'
            : 'text-white';
    }


    function getCompletionTime() {

        if (!result || result.timeline.length === 0) {
            return 0;
        }

        return Math.max(
            ...result.timeline.map((block) => block.end)
        );
    }

</script>


<svelte:head>
    <title>CPU Scheduling | OS Algorithm Simulator</title>

    <meta
        name="description"
        content="Simulate and visualize CPU scheduling algorithms."
    />
</svelte:head>


<div class="space-y-8 pb-10">

    <!-- PAGE HEADER -->

    <section class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

        <div>

            <div class="mb-3 flex items-center gap-2">

                <span class="h-2 w-2 rounded-full bg-cyan-400"></span>

                <span class="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                    CPU MANAGEMENT
                </span>

            </div>

            <h1 class="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                CPU Scheduling
            </h1>

            <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                Configure processes, choose a scheduling algorithm and
                visualize how the CPU distributes execution time.
            </p>

        </div>


        <div class="flex items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-900 px-4 py-3">

            <span class="h-2 w-2 rounded-full bg-emerald-400"></span>

            <span class="text-xs font-medium text-slate-300">
                API Integration
            </span>

        </div>

    </section>



    <!-- SUMMARY CARDS -->

    <section class="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-5">

            <p class="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Processes
            </p>

            <div class="mt-3 flex items-end justify-between">

                <span class="text-3xl font-bold text-white">
                    {totalProcesses.toString().padStart(2, '0')}
                </span>

                <span class="text-xs text-slate-500">
                    Processes
                </span>

            </div>

        </div>


        <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-5">

            <p class="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Burst Time
            </p>

            <div class="mt-3 flex items-end justify-between">

                <span class="text-3xl font-bold text-white">
                    {totalBurstTime}
                </span>

                <span class="text-xs text-slate-500">
                    Time Units
                </span>

            </div>

        </div>


        <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-5">

            <p class="text-xs font-medium uppercase tracking-wider text-slate-500">
                Selected Algorithm
            </p>

            <div class="mt-3">

                <span class="text-2xl font-bold text-cyan-400">
                    {selectedAlgorithmDetails.shortName}
                </span>

            </div>

        </div>

    </section>



    <!-- ALGORITHM SELECTOR -->

    <section class="space-y-4">

        <div>

            <h2 class="text-lg font-semibold text-white">
                Select Algorithm
            </h2>

            <p class="mt-1 text-sm text-slate-500">
                Choose how the CPU should schedule the processes.
            </p>

        </div>


        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">

            {#each algorithms as algorithm (algorithm.id)}

                <button
                    type="button"
                    onclick={() => changeAlgorithm(algorithm.id)}
                    class={`rounded-xl border p-4 text-left transition ${
                        selectedAlgorithm === algorithm.id
                            ? 'border-cyan-500/70 bg-cyan-500/10'
                            : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                    }`}
                >

                    <div class="flex items-center justify-between">

                        <span class={`text-sm font-bold ${
                            selectedAlgorithm === algorithm.id
                                ? 'text-cyan-400'
                                : 'text-slate-300'
                        }`}>
                            {algorithm.shortName}
                        </span>

                        {#if selectedAlgorithm === algorithm.id}

                            <span class="h-2 w-2 rounded-full bg-cyan-400"></span>

                        {/if}

                    </div>

                    <h3 class="mt-3 text-sm font-semibold text-white">
                        {algorithm.name}
                    </h3>

                    <p class="mt-2 text-xs leading-5 text-slate-500">
                        {algorithm.description}
                    </p>

                </button>

            {/each}

        </div>

    </section>



    <!-- PROCESS CONFIGURATION -->

    <section class="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">

        <div class="flex flex-col gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between">

            <div>

                <h2 class="text-lg font-semibold text-white">
                    Process Configuration
                </h2>

                <p class="mt-1 text-sm text-slate-500">
                    Add and manage the processes that will enter the ready queue.
                </p>

            </div>


            <button
                type="button"
                onclick={resetProcesses}
                class="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-slate-500 hover:text-white"
            >
                Reset Processes
            </button>

        </div>



        <!-- ADD PROCESS FORM -->

        <div class="grid grid-cols-1 gap-4 border-b border-slate-800 p-5 sm:grid-cols-2 lg:grid-cols-4">

            <div>

                <label for="arrival" class="mb-2 block text-xs font-medium text-slate-400">
                    Arrival Time
                </label>

                <input
                    id="arrival"
                    type="number"
                    min="0"
                    step="1"
                    bind:value={newArrival}
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
                />

            </div>


            <div>

                <label for="burst" class="mb-2 block text-xs font-medium text-slate-400">
                    Burst Time
                </label>

                <input
                    id="burst"
                    type="number"
                    min="1"
                    step="1"
                    bind:value={newBurst}
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
                />

            </div>


            <div>

                <label for="priority" class="mb-2 block text-xs font-medium text-slate-400">
                    Priority
                </label>

                <input
                    id="priority"
                    type="number"
                    min="1"
                    step="1"
                    bind:value={newPriority}
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
                />

            </div>


            <div class="flex items-end">

                <button
                    type="button"
                    onclick={addProcess}
                    class="w-full rounded-lg bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                    + Add Process
                </button>

            </div>

        </div>



        <!-- PROCESS TABLE -->

        <div class="overflow-x-auto">

            <table class="w-full min-w-[600px] text-left">

                <thead class="bg-slate-950/60">

                    <tr class="text-xs uppercase tracking-wider text-slate-500">

                        <th class="px-5 py-4 font-medium">Process</th>

                        <th class="px-5 py-4 font-medium">Arrival Time</th>

                        <th class="px-5 py-4 font-medium">Burst Time</th>

                        <th class="px-5 py-4 font-medium">Priority</th>

                        <th class="px-5 py-4 text-right font-medium">Action</th>

                    </tr>

                </thead>


                <tbody class="divide-y divide-slate-800">

                    {#each processes as process (process.id)}

                        <tr class="text-sm">

                            <td class="px-5 py-4">

                                <span class="rounded-md border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-400">
                                    {process.id}
                                </span>

                            </td>


                            <td class="px-5 py-4">

                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    bind:value={process.arrival}
                                    onchange={() => {
                                        result = null;
                                        hasRun = false;
                                    }}
                                    class="w-20 rounded-md border border-slate-700 bg-slate-950 px-2 py-2 text-sm text-white outline-none focus:border-cyan-500"
                                />

                            </td>


                            <td class="px-5 py-4">

                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    bind:value={process.burst}
                                    onchange={() => {
                                        result = null;
                                        hasRun = false;
                                    }}
                                    class="w-20 rounded-md border border-slate-700 bg-slate-950 px-2 py-2 text-sm text-white outline-none focus:border-cyan-500"
                                />

                            </td>


                            <td class="px-5 py-4">

                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    bind:value={process.priority}
                                    onchange={() => {
                                        result = null;
                                        hasRun = false;
                                    }}
                                    class="w-20 rounded-md border border-slate-700 bg-slate-950 px-2 py-2 text-sm text-white outline-none focus:border-cyan-500"
                                />

                            </td>


                            <td class="px-5 py-4 text-right">

                                <button
                                    type="button"
                                    onclick={() => removeProcess(process.id)}
                                    class="rounded-md px-3 py-2 text-xs font-medium text-rose-400 transition hover:bg-rose-500/10"
                                >
                                    Remove
                                </button>

                            </td>

                        </tr>

                    {:else}

                        <tr>

                            <td colspan="5" class="px-5 py-10 text-center text-sm text-slate-500">
                                No processes added. Add a process to begin.
                            </td>

                        </tr>

                    {/each}

                </tbody>

            </table>

        </div>



        <!-- PRIORITY INFORMATION -->

        {#if selectedAlgorithm === 'priority'}

            <div class="border-t border-amber-500/20 bg-amber-500/5 px-5 py-4">

                <p class="text-xs leading-6 text-amber-300">
                    Note: Your current backend implementation of Priority Scheduling
                    assumes all processes arrive at time 0. Arrival Time is therefore
                    not considered by this algorithm.
                </p>

            </div>

        {/if}

    </section>



    <!-- ROUND ROBIN CONFIGURATION -->

    {#if selectedAlgorithm === 'round-robin'}

        <section class="rounded-xl border border-violet-500/20 bg-violet-500/5 p-5">

            <div class="max-w-sm">

                <label for="quantum" class="mb-2 block text-sm font-semibold text-white">
                    Time Quantum
                </label>

                <p class="mb-4 text-xs leading-5 text-slate-400">
                    Maximum time a process can execute before the CPU moves
                    to the next process in the ready queue.
                </p>

                <input
                    id="quantum"
                    type="number"
                    min="1"
                    step="1"
                    bind:value={quantum}
                    class="w-full rounded-lg border border-violet-500/30 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
                />

            </div>

        </section>

    {/if}



    <!-- RUN SIMULATION -->

    <section class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>

            <h2 class="text-lg font-semibold text-white">
                Ready to simulate?
            </h2>

            <p class="mt-1 text-sm text-slate-500">
                Your configuration will be sent to the FastAPI backend.
            </p>

        </div>


        <button
            type="button"
            onclick={runSimulation}
            disabled={loading || processes.length === 0}
            class="flex items-center justify-center gap-3 rounded-lg bg-cyan-500 px-7 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
        >

            {#if loading}

                <span class="h-4 w-4 animate-spin rounded-full border-2 border-slate-950/30 border-t-slate-950"></span>

                Running Simulation...

            {:else}

                Run Simulation

                <span>→</span>

            {/if}

        </button>

    </section>



    <!-- ERROR MESSAGE -->

    {#if error}

        <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">

            <p class="text-sm font-medium text-rose-400">
                Simulation Error
            </p>

            <p class="mt-1 text-sm text-rose-300">
                {error}
            </p>

        </div>

    {/if}



    <!-- SIMULATION RESULTS -->

    {#if hasRun && result}

        <section class="space-y-6 border-t border-slate-800 pt-8">

            <div>

                <div class="mb-3 flex items-center gap-2">

                    <span class="h-2 w-2 rounded-full bg-emerald-400"></span>

                    <span class="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                        SIMULATION COMPLETE
                    </span>

                </div>

                <h2 class="text-2xl font-bold text-white">
                    Simulation Results
                </h2>

                <p class="mt-2 text-sm text-slate-400">
                    Execution timeline and scheduling metrics for
                    {selectedAlgorithmDetails.name}.
                </p>

            </div>



            <!-- AVERAGE METRICS -->

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div class="rounded-xl border border-slate-800 bg-slate-900 p-5">

                    <p class="text-xs uppercase tracking-wider text-slate-500">
                        Average Waiting Time
                    </p>

                    <p class="mt-3 text-3xl font-bold text-cyan-400">
                        {formatTime(result.averages.waiting)}
                    </p>

                    <p class="mt-1 text-xs text-slate-500">
                        Time Units
                    </p>

                </div>


                <div class="rounded-xl border border-slate-800 bg-slate-900 p-5">

                    <p class="text-xs uppercase tracking-wider text-slate-500">
                        Average Turnaround Time
                    </p>

                    <p class="mt-3 text-3xl font-bold text-violet-400">
                        {formatTime(result.averages.turnaround)}
                    </p>

                    <p class="mt-1 text-xs text-slate-500">
                        Time Units
                    </p>

                </div>


                <div class="rounded-xl border border-slate-800 bg-slate-900 p-5">

                    <p class="text-xs uppercase tracking-wider text-slate-500">
                        Average Response Time
                    </p>

                    <p class="mt-3 text-3xl font-bold text-emerald-400">
                        {formatTime(result.averages.response)}
                    </p>

                    <p class="mt-1 text-xs text-slate-500">
                        Time Units
                    </p>

                </div>

            </div>



            <!-- GANTT CHART -->

            <div class="rounded-xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">

                <div class="mb-6">

                    <h3 class="text-lg font-semibold text-white">
                        Gantt Chart
                    </h3>

                    <p class="mt-1 text-xs text-slate-500">
                        Visual representation of CPU execution over time.
                    </p>

                </div>


                {#if result.timeline.length > 0}

                    <div class="overflow-x-auto pb-3">

                        <div
                            class="flex min-w-full"
                            style={`width: ${Math.max(100, maxTimelineTime * 45)}px;`}
                        >

                            {#each result.timeline as block, index (`${block.process}-${block.start}-${block.end}`)}

                                <div
                                    class="flex min-w-0 flex-col items-center"
                                    style={`width: ${getTimelineWidth(block.start, block.end)}%;`}
                                >

                                    <div
                                        class={`flex h-16 w-full items-center justify-center border-r-2 border-slate-950 text-sm font-bold ${getTimelineColor(block.process)} ${getTimelineTextColor(block.process)}`}
                                    >

                                        {block.process}

                                    </div>


                                    <div class="mt-2 flex w-full justify-between text-xs text-slate-500">

                                        <span>
                                            {block.start}
                                        </span>

                                        {#if index === result.timeline.length - 1}

                                            <span>
                                                {block.end}
                                            </span>

                                        {/if}

                                    </div>

                                </div>

                            {/each}

                        </div>

                    </div>


                    <div class="mt-6 flex flex-wrap gap-4">

                        {#each [...new Set(result.timeline.map((block) => block.process))] as process (process)}

                            <div class="flex items-center gap-2">

                                <span class={`h-3 w-3 rounded-sm ${getTimelineColor(process)}`}></span>

                                <span class="text-xs text-slate-400">
                                    {process}
                                </span>

                            </div>

                        {/each}

                    </div>

                {:else}

                    <p class="py-10 text-center text-sm text-slate-500">
                        No timeline data returned by the backend.
                    </p>

                {/if}

            </div>



            <!-- PROCESS RESULTS TABLE -->

            <div class="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">

                <div class="border-b border-slate-800 p-5">

                    <h3 class="text-lg font-semibold text-white">
                        Process Results
                    </h3>

                    <p class="mt-1 text-xs text-slate-500">
                        Detailed scheduling metrics for each process.
                    </p>

                </div>


                <div class="overflow-x-auto">

                    <table class="w-full min-w-[850px] text-left">

                        <thead class="bg-slate-950/60">

                            <tr class="text-xs uppercase tracking-wider text-slate-500">

                                <th class="px-5 py-4 font-medium">Process</th>

                                <th class="px-5 py-4 font-medium">Arrival</th>

                                <th class="px-5 py-4 font-medium">Burst</th>

                                <th class="px-5 py-4 font-medium">Priority</th>

                                <th class="px-5 py-4 font-medium">Start</th>

                                <th class="px-5 py-4 font-medium">Completion</th>

                                <th class="px-5 py-4 font-medium">Waiting</th>

                                <th class="px-5 py-4 font-medium">Turnaround</th>

                                <th class="px-5 py-4 font-medium">Response</th>

                            </tr>

                        </thead>


                        <tbody class="divide-y divide-slate-800">

                            {#each result.results as process (process.id)}

                                <tr class="text-sm text-slate-300">

                                    <td class="px-5 py-4 font-semibold text-cyan-400">
                                        {process.id}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.arrival)}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.burst)}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.priority)}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.start)}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.completion)}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.waiting)}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.turnaround)}
                                    </td>

                                    <td class="px-5 py-4">
                                        {formatTime(process.response)}
                                    </td>

                                </tr>

                            {/each}

                        </tbody>

                    </table>

                </div>

            </div>



            <!-- SUMMARY -->

            <div class="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">

                <h3 class="text-sm font-semibold text-emerald-400">
                    Simulation Summary
                </h3>

                <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">

                    <div>

                        <p class="text-xs text-slate-500">
                            Completed Processes
                        </p>

                        <p class="mt-1 text-xl font-bold text-white">
                            {result.results.length}
                        </p>

                    </div>


                    <div>

                        <p class="text-xs text-slate-500">
                            Total Execution Time
                        </p>

                        <p class="mt-1 text-xl font-bold text-white">
                            {getCompletionTime()} units
                        </p>

                    </div>


                    <div>

                        <p class="text-xs text-slate-500">
                            Scheduling Algorithm
                        </p>

                        <p class="mt-1 text-xl font-bold text-white">
                            {selectedAlgorithmDetails.shortName}
                        </p>

                    </div>

                </div>

            </div>

        </section>

    {/if}

</div>