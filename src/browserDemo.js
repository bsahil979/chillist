import { sampleItems } from "../shared/sample.js";

const storageKey = "chillist-demo-v1";
function withId(item) {
  return { ...item, _id: crypto.randomUUID() };
}
export function browserRequest(method, id, data) {
  const stored = localStorage.getItem(storageKey);
  const items = stored ? JSON.parse(stored) : sampleItems().map(withId);
  let result;
  if (method === "GET") {
    result = items;
  } else if (method === "POST") {
    result = withId({ ...data, name: data.name.trim() });
    items.push(result);
  } else {
    const index = items.findIndex((item) => item._id === id);
    if (index < 0)
      throw Object.assign(new Error("Item already removed."), { status: 404 });
    if (method === "DELETE") items.splice(index, 1);
    else {
      result = { ...data, name: data.name.trim(), _id: id };
      items[index] = result;
    }
  }
  if (!stored || method !== "GET")
    localStorage.setItem(storageKey, JSON.stringify(items));
  return result;
}
