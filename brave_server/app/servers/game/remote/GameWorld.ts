import { Application, FrontendOrBackendSession } from "pinus";
import { DBInfo } from "../../../data/database/DBInfo";
import { DBUtils } from "../../../data/database/DBUtils";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";


export default function (app: Application) {
    return new GameWorld(app);
}

// UserRpc的命名空间自动合并
declare global {
    interface UserRpc {
        game: {
            // 一次性定义一个类自动合并到UserRpc中
            GameRemote: RemoterClass<FrontendOrBackendSession, GameWorld>;
        };
    }
}


/**
 * 远程调用工具
 */
export class GameWorld {

    constructor(private app: Application) {
    }


    /**
     * 玩家简易信息
     * @param playerId 
     */
    public async getPlayerSnapshot(serverId: number, playerId: number) {
        const info = DBInfo.create().init(E_DBType.PlayerSnapshot, 0);
        info.dbJsonData = null;
        info.mainKey = playerId;
        DBUtils.load(this.app, null, info);
        const strv = info.dbJsonData;
        info.destroy();
        return strv;
    }
}