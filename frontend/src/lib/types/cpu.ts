export type Algorithm =
    | 'fcfs'
    | 'sjf'
    | 'srtf'
    | 'priority'
    | 'round-robin';

export type Process = {
    id: string;
    arrival: number;
    burst: number;
    priority: number;
};

export type TimelineBlock = {
    process: string;
    start: number;
    end: number;
};

export type ProcessResult = {
    id: string;
    arrival?: number;
    burst: number;
    priority?: number;
    start?: number;
    completion: number;
    waiting: number;
    turnaround: number;
    response: number;
};

export type SchedulingAverages = {
    waiting: number;
    turnaround: number;
    response: number;
};

export type CPUResponse = {
    timeline: TimelineBlock[];
    results: ProcessResult[];
    averages: SchedulingAverages;
};

export type CPURequest = {
    processes: Process[];
};

export type RoundRobinRequest = CPURequest & {
    quantum: number;
};