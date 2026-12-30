import type {
    Algorithm,
    CPURequest,
    CPUResponse,
    Process,
    RoundRobinRequest
} from '#lib/types/cpu.ts';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const endpoints: Record<Algorithm, string> = {
    fcfs: '/cpu/fcfs',
    sjf: '/cpu/sjf',
    srtf: '/cpu/srtf',
    priority: '/cpu/priority',
    'round-robin': '/cpu/round-robin'
};

export async function runCPUScheduling(
    algorithm: Algorithm,
    processes: Process[],
    quantum?: number
): Promise<CPUResponse> {

    const url = `${API_BASE_URL}${endpoints[algorithm]}`;

    let requestBody: CPURequest | RoundRobinRequest = {
        processes
    };

    // Round Robin requires an additional quantum value
    if (algorithm === 'round-robin') {

        if (!quantum || quantum <= 0) {
            throw new Error('Time quantum must be greater than zero.');
        }

        requestBody = {
            processes,
            quantum
        };
    }

    const response = await fetch(url, {
        method: 'POST',

        headers: {
            'Content-Type': 'application/json'
        },

        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {

        let errorMessage = `API Error: ${response.status}`;

        try {
            const errorData = await response.json();

            if (errorData.detail) {
                errorMessage = errorData.detail;
            }

        } catch {
            // Keep the default error message
        }

        throw new Error(errorMessage);
    }

    return await response.json() as CPUResponse;
}