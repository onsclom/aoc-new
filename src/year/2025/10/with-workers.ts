import * as a from "@utils";
import input from "./input.txt";

const lines = input.trim().split("\n");

const machines = lines.map((line) => {
  const [goal, ...extra] = line.split(" ");
  const parsedGoal = goal!
    .slice(1, -1)
    .split("")
    .map((cur) => cur === "#");
  const buttons = extra.slice(0, -1);
  const parsedButtons = buttons.map((button) =>
    button.slice(1, -1).split(",").map(Number),
  );

  const part2Goal = extra[extra.length - 1]!.slice(1, -1)
    .split(",")
    .map(Number);

  return {
    goal: parsedGoal,
    buttons: parsedButtons,
    part2Goal,
  };
});

{
  const part2Machines = machines.map((machine) => ({
    buttons: machine.buttons,
    goal: machine.part2Goal,
  }));

  console.log(`Starting worker pool for ${part2Machines.length} machines...`);
  const startTime = performance.now();

  // Create a worker pool with one worker per CPU core
  const workerCount = 16;
  console.log(`Using ${workerCount} workers`);

  const workers: Worker[] = [];
  const resolvers = new Map<
    number,
    (value: { index: number; steps: number }) => void
  >();

  // Create worker pool
  for (let i = 0; i < workerCount; i++) {
    const worker = new Worker(
      new URL("./pool-worker.ts", import.meta.url).href,
    );

    worker.onmessage = (event: MessageEvent<{ id: number; steps: number }>) => {
      const { id, steps } = event.data;
      const resolve = resolvers.get(id);
      if (resolve) {
        console.log(`Machine ${id}: ${steps} steps`);
        resolve({ index: id, steps });
        resolvers.delete(id);
      }
    };

    workers.push(worker);
  }

  // Process all machines using the worker pool
  const machinePromises = part2Machines.map((machine, index) => {
    return new Promise<{ index: number; steps: number }>((resolve) => {
      resolvers.set(index, resolve);
      // Round-robin assignment to workers
      const workerIndex = index % workerCount;
      workers[workerIndex]!.postMessage({ id: index, machine });
    });
  });

  // Wait for all machines to complete
  const allResults = await Promise.all(machinePromises);

  // Cleanup workers
  workers.forEach((w) => w.terminate());

  const totalTime = performance.now() - startTime;
  const buttonPresses = allResults.reduce(
    (sum, result) => sum + result.steps,
    0,
  );
  console.log(`Total button presses: ${buttonPresses}`);
  console.log(`Total time: ${totalTime.toFixed(0)}ms`);
}
