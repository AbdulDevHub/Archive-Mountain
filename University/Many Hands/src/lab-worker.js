import * as tasks from "./tasks.js";

onmessage = ({ data }) => {
  try {
    postMessage({ result: tasks[data.task](data) });
  } catch (error) {
    postMessage({ error: String(error) });
  }
};
