import * as fs from "fs";
import * as path from "path";

const root = process.cwd();

try {
    fs.watch(root, { recursive: true }, function (ev, filename) {
        try {
            const fullname = path.join(root, filename);
            const abs = require.resolve(fullname);
            if (Object.prototype.hasOwnProperty.call(require.cache, abs)) {
                console.log("cache exists, try delete cache: ", filename);
                if (delete require.cache[abs]) {
                    console.log("delete cache success");
                } else {
                    console.log("cache not found: %s", fullname)
                }
            }
        } catch (e) {
            console.log("reload error: %s", e.message);
        }
    });

} catch (e) {
    console.log("watch error:", e)
}