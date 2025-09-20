const createPinus = require('./pinus-jsclient-websocket');

const host = "localhost";
const port = 3015;

function test() {
    const pinus = createPinus();
    pinus.on("close", function () {
        console.log("client close");
    });
    pinus.init({ host, port, log: true }, function (client) {
        console.log("socket init", client);
    });
}

for (var i = 0; i < 3; i++) {
    test();
}