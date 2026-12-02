/**
 * share-card — share a film as a cinema ticket (cream, or black and gold;
 * square or story). Pages mount ShareCardButton; the dialog and the image
 * export load only when it is opened.
 *
 * `serializeCardData` is the shape a future backend could persist to power
 * /card/:id. Nothing is persisted yet.
 */
export { default as ShareCardButton } from "./components/ShareCardButton";
export { serializeCardData } from "./utils/shareCard";
