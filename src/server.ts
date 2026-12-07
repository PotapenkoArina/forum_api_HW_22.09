import { createApp } from "./app.js";
import { config } from "./config.js";

const app = createApp(config);

app.listen(config.port, config.host, () => {
	console.log(`Сервер запущен на http://${config.host}:${config.port}`);
});
