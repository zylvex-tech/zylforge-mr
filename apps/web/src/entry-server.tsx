import { renderToString } from "react-dom/server";
import App from "./App";
export { pages } from "./content/pages";
export { mediaManifest } from "./content/media-manifest";
export const render = (path: string) => renderToString(<App path={path} />);
