import { Application, BackendSession, FrontendOrBackendSession, getLogger, HandlerCallback, pinus, RESERVED, RouteCallback, ServerInfo } from 'pinus';
import { Mysql } from "./app/dao/mysql/Mysql";
import { E_GameConfig } from './app/data/defs/com/E_GameConfig';
import { ExcelData } from './app/data/excel/ExcelData';
import { CEExcel } from './app/data/excel_extend/CEExcel';
import { SDRandomEvent } from './app/data/server/SDRandomEvent';
import { LoginFilter } from './app/filters/LoginFilter';
import { UnLoginError } from './app/filters/UnLoginError';
import { preload } from './preload';



// import "./reload";

/**
 *  替换全局Promise
 *  自动解析sourcemap
 *  捕获全局错误
 */
preload();

/**
 * Init app for client.
 */
let app = pinus.createApp();
app.set('name', 'brave');


// web-socket
app.configure('production|development', 'gate', () => {
    app.set('connectorConfig',
        {
            connector: pinus.connectors.hybridconnector,
            useDict: true,
            useProtobuf: true
        });
});
app.configure('production|development', 'connector', () => {
    app.set('connectorConfig',
        {
            connector: pinus.connectors.hybridconnector,
            heartbeat: 18,
            useDict: true,
            useProtobuf: true
        });
});

const all_servers = "connector|game|data|mysys|battle|chat|chat_world|sysloop";

//数据处理

//excel
app.configure('production|development', all_servers, () => {
    ExcelData.loadData(app);
    CEExcel.init();
    SDRandomEvent.init();
});

//redis
app.loadConfig("redis", app.getBase() + "/config/redis.json");
app.configure('production|development', all_servers, () => {
    const redisConfig = app.get('redis');
    if (!redisConfig) {
        getLogger('config').error('load redis config error.');
    }
    else {
        redisConfig.db = redisConfig.database;
    }
    // const rdclient = new MyRedis(redisConfig);
    // app.set(E_GameConfig.DB_REDIS_NAME, rdclient);
});

//sql
app.loadConfig("mysql", app.getBase() + "/config/mysql.json");
app.configure('production|development', 'data|sysloop', () => {
    const sqlConfig = app.get('mysql');
    const dbclient = new Mysql(sqlConfig);
    app.set(E_GameConfig.DB_MYSQL_NAME, dbclient);              // app.get("dbclient") 来使用
});


//filter
app.configure('production|development', "game", () => {
    app.filter(new LoginFilter());
    app.set(RESERVED.ERROR_HANDLER, (err: Error, msg: any, resp: any, session: FrontendOrBackendSession, next: HandlerCallback) => {
        if (err === UnLoginError.instance) {
            next(null, resp);
        }
        else {
            next(err, resp);
        }
    });
});


/**路由配置 */
const configRoute = (
    serverType: string,
    configCb: (session: BackendSession, msg: any, app: Application, servers: ServerInfo[]) => string
) => {
    app.route(
        serverType,
        (session: BackendSession, _msg: any, app: Application, cb: RouteCallback) => {
            const serverList = app.getServersByType(serverType);
            if (!serverList || serverList.length === 0) {
                cb(new Error('can not find ' + serverType + ' servers.'));
                return;
            }

            if (serverList.length > 1) {
                try {
                    const id = configCb(session, _msg, app, serverList);
                    cb(null, id);
                }
                catch {
                }
            }
            else {
                cb(null, serverList[0].id);
            }
        }
    );
}


//route
app.configure('production|development', () => {

    //游戏主逻辑
    {
        // configRoute('game', (session: BackendSession, msg: any, _, serverList: ServerInfo[]) => {
        //     const uid = session.uid ? Number(session.uid) : 0;
        //     return serverList[uid % serverList.length].id;
        // });
    }

    //聊天
    {
        const serverType = 'chat';
        configRoute(serverType, (session: BackendSession, msg: any) => {
            // return serverList[0].id;    //by fhh
            const serverId = msg.serverId || 1;
            return serverType + '-' + (1 + (serverId % 3));
            // const serverName = await app.rpc.mysys.ServerIdMgr.getChatServerName(session, serverId);
            // return serverName || serverList[0].id;
        });
    }

    //数据
    // {
    //     const serverType = 'data';
    //     let serverCount = 3;        //by fhh
    //     configRoute(serverType, (_, msg: any, __, serverList: ServerInfo[]) => {
    //         const info: DBInfo = msg.args[0];
    //         let index = 1;

    //         if (typeof (info.mainKey) === 'number') {
    //             index = 1 + (info.mainKey % serverCount);
    //         }
    //         else {
    //             const idx = info.mainKey.length + info.mainKey.charCodeAt(0) % 64;
    //             index = 1 + (idx % serverCount);
    //         }
    //         return serverType + '-' + index;
    //     });
    // }
});

// start app
app.start();
