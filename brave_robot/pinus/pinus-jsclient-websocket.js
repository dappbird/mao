const WebSocket = require('ws');
const protobuf = require('./pinus-protobuf');
const Protocol = require('./pinus-protocol');
const EventEmitter = require('./Emitter');

function createPinus() {


    var JS_WS_CLIENT_TYPE = 'js-websocket';
    var JS_WS_CLIENT_VERSION = '0.0.1';

    var Package = Protocol.Package;
    var Message = Protocol.Message;

    var RES_OK = 200;
    var RES_FAIL = 500;
    var RES_OLD_CLIENT = 501;

    if (typeof Object.create !== 'function') {
        Object.create = function (o) {
            function F() { }
            F.prototype = o;
            return new F();
        };
    }

    var pinus = Object.create(EventEmitter.prototype); // object extend from object
    var socket = null;
    var reqId = 0;
    var callbacks = {};
    var handlers = {};
    //Map from request id to route
    var routeMap = {};

    var heartbeatInterval = 0;
    var heartbeatTimeout = 0;
    var nextHeartbeatTimeout = 0;
    var gapThreshold = 100;   // heartbeat gap threashold
    var heartbeatId = null;
    var heartbeatTimeoutId = null;

    var handshakeCallback = null;

    var handshakeBuffer = {
        'sys': {
            type: JS_WS_CLIENT_TYPE,
            version: JS_WS_CLIENT_VERSION
        },
        'user': {
        }
    };

    var initCallback = null;

    pinus.init = function (params, cb) {
        initCallback = cb;
        var host = params.host;
        var port = params.port;

        var url = 'ws://' + host;
        if (port) {
            url += ':' + port;
        }

        handshakeBuffer.user = params.user;
        handshakeCallback = params.handshakeCallback;
        initWebSocket(url, cb);
    };

    var initWebSocket = function (url, cb) {
        // console.log('connect to ' + url);    //by fhh
        var onopen = function (event) {
            var obj = Package.encode(Package.TYPE_HANDSHAKE, Protocol.strencode(JSON.stringify(handshakeBuffer)));
            send(obj);
        };
        var onmessage = function (event) {
            processPackage(Package.decode(event.data), cb);
            // new package arrived, update the heartbeat timeout
            if (heartbeatTimeout) {
                nextHeartbeatTimeout = Date.now() + heartbeatTimeout;
            }
        };
        var onerror = function (event) {
            pinus.emit('io-error', event);
            // console.error('socket error: ', event);  //by fhh
        };
        var onclose = function (event) {
            pinus.emit('close', event);
            // console.error('socket close: ', event);  // by fhh
        };
        socket = new WebSocket(url);
        socket.binaryType = 'arraybuffer';
        socket.onopen = onopen;
        socket.onmessage = onmessage;
        socket.onerror = onerror;
        socket.onclose = onclose;
    };

    pinus.disconnect = function () {
        if (socket) {
            if (socket.disconnect) socket.disconnect();
            if (socket.close) socket.close();
            // console.log('disconnect');  // by fhh
            socket = null;
        }

        if (heartbeatId) {
            clearTimeout(heartbeatId);
            heartbeatId = null;
        }
        if (heartbeatTimeoutId) {
            clearTimeout(heartbeatTimeoutId);
            heartbeatTimeoutId = null;
        }
    };

    pinus.request = function (route, msg, cb) {
        if (arguments.length === 2 && typeof msg === 'function') {
            cb = msg;
            msg = {};
        } else {
            msg = msg || {};
        }
        route = route || msg.route;
        if (!route) {
            return 0;
        }

        reqId++;

        //add by fhh
        if (0 === reqId % 128) {
            reqId++;
        }

        sendMessage(reqId, route, msg);

        callbacks[reqId] = cb;
        routeMap[reqId] = route;

        return reqId;   //add by fhh，返回用作标记
    };

    pinus.notify = function (route, msg) {
        msg = msg || {};
        sendMessage(0, route, msg);
    };

    var sendMessage = function (reqId, route, msg) {
        var type = reqId ? Message.TYPE_REQUEST : Message.TYPE_NOTIFY;

        //compress message by protobuf
        var protos = !!pinus.data.protos ? pinus.data.protos.client : {};
        if (!!protos[route]) {
            msg = protobuf.encode(route, msg);
        } else {
            msg = Protocol.strencode(JSON.stringify(msg));
        }


        var compressRoute = 0;
        if (pinus.dict && pinus.dict[route]) {
            route = pinus.dict[route];
            compressRoute = 1;
        }

        msg = Message.encode(reqId, type, compressRoute, route, msg);
        var packet = Package.encode(Package.TYPE_DATA, msg);
        send(packet);
    };

    var send = function (packet) {
        if (socket){
            socket.send(packet.buffer);
        }
    };


    var handler = {};

    var heartbeat = function (data) {
        if (!heartbeatInterval) {
            // no heartbeat
            return;
        }

        var obj = Package.encode(Package.TYPE_HEARTBEAT);
        if (heartbeatTimeoutId) {
            clearTimeout(heartbeatTimeoutId);
            heartbeatTimeoutId = null;
        }

        if (heartbeatId) {
            // already in a heartbeat interval
            return;
        }

        heartbeatId = setTimeout(function () {
            heartbeatId = null;
            send(obj);

            nextHeartbeatTimeout = Date.now() + heartbeatTimeout;
            heartbeatTimeoutId = setTimeout(heartbeatTimeoutCb, heartbeatTimeout);
        }, heartbeatInterval);
    };

    var heartbeatTimeoutCb = function () {
        var gap = nextHeartbeatTimeout - Date.now();
        if (gap > gapThreshold) {
            heartbeatTimeoutId = setTimeout(heartbeatTimeoutCb, gap);
        } else {
            // console.error('server heartbeat timeout');   // by fhh
            pinus.emit('heartbeat timeout');
            pinus.disconnect();
        }
    };

    var handshake = function (data) {
        data = JSON.parse(Protocol.strdecode(data));
        if (data.code === RES_OLD_CLIENT) {
            pinus.emit('error', 'client version not fullfill');
            return;
        }

        if (data.code !== RES_OK) {
            pinus.emit('error', 'handshake fail');
            return;
        }

        handshakeInit(data);

        var obj = Package.encode(Package.TYPE_HANDSHAKE_ACK);
        send(obj);
        if (initCallback) {
            initCallback(socket);
            initCallback = null;
        }
    };

    var onData = function (data) {
        //probuff decode
        var msg = Message.decode(data);

        if (msg.id > 0) {
            msg.route = routeMap[msg.id];
            delete routeMap[msg.id];
            if (!msg.route) {
                return;
            }
        }

        msg.body = deCompose(msg);

        processMessage(pinus, msg);
    };

    var onKick = function (data) {
        pinus.emit('onKick');
    };

    handlers[Package.TYPE_HANDSHAKE] = handshake;
    handlers[Package.TYPE_HEARTBEAT] = heartbeat;
    handlers[Package.TYPE_DATA] = onData;
    handlers[Package.TYPE_KICK] = onKick;

    var processPackage = function (msg) {
        handlers[msg.type](msg.body);
    };

    var processMessage = function (pinus, msg) {
        if (!msg.id) {
            // server push message
            pinus.emit(msg.route, msg.body);
            return;
        }

        //if have a id then find the callback function with the request
        var cb = callbacks[msg.id];

        delete callbacks[msg.id];
        if (typeof cb !== 'function') {
            return;
        }

        cb(msg.body, msg.id); //msg.id add by fhh
        return;
    };

    var processMessageBatch = function (pinus, msgs) {
        for (var i = 0, l = msgs.length; i < l; i++) {
            processMessage(pinus, msgs[i]);
        }
    };

    var deCompose = function (msg) {
        var protos = !!pinus.data.protos ? pinus.data.protos.server : {};
        var abbrs = pinus.data.abbrs;
        var route = msg.route;

        //Decompose route from dict
        if (msg.compressRoute) {
            if (!abbrs[route]) {
                return {};
            }

            route = msg.route = abbrs[route];
        }
        if (!!protos[route]) {
            return protobuf.decode(route, msg.body);
        } else {
            return JSON.parse(Protocol.strdecode(msg.body));
        }

        return msg;
    };

    var handshakeInit = function (data) {
        if (data.sys && data.sys.heartbeat) {
            heartbeatInterval = data.sys.heartbeat * 1000;   // heartbeat interval
            heartbeatTimeout = heartbeatInterval * 2;        // max heartbeat timeout
        } else {
            heartbeatInterval = 0;
            heartbeatTimeout = 0;
        }

        initData(data);

        if (typeof handshakeCallback === 'function') {
            handshakeCallback(data.user);
        }
    };

    //Initilize data used in pinus client
    var initData = function (data) {
        if (!data || !data.sys) {
            return;
        }
        pinus.data = pinus.data || {};
        var dict = data.sys.dict;
        var protos = data.sys.protos;

        //Init compress dict
        if (dict) {
            pinus.data.dict = dict;
            pinus.data.abbrs = {};

            for (var route in dict) {
                pinus.data.abbrs[dict[route]] = route;
            }
        }

        //Init protobuf protos
        if (protos) {
            pinus.data.protos = {
                server: protos.server || {},
                client: protos.client || {}
            };
            if (!!protobuf) {
                protobuf.init({ encoderProtos: protos.client, decoderProtos: protos.server });
            }
        }
    };

    // module.exports = pinus;
    return pinus;
}

module.exports = createPinus;