import { Application, BackendSession, getLogger } from "pinus";
import { HashMap } from "../../../api/struct/HashMap";
import { DBInfo } from "../../../data/database/DBInfo";
import { DBUtils } from "../../../data/database/DBUtils";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDServer } from "../../../data/server/SDServer";
import { Player } from "../../../data/struct/Player";


export default function (app: Application) {
    return new PlayerHandler(app);
}


/**
 * 角色
 */
export class PlayerHandler {
    constructor(private app: Application) {

    }


    /**
    * 重载
    * @param msg 
    * @param session 
    * @returns 
    */
    public async reload(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            return {
                c: 0,
                player: player.stringify(true)
            };
        });
    }


    /**
     * 玩家简易信息
     * @param msg 
     * @param session 
     */
    public async getPlayerSnapshot(msg: any, session: BackendSession) {

        const reqServerId: number = msg.server_id;
        const ids: number[] = msg.ids;

        const sysPlayer = await SDServer.getSystemPlayer(this.app, session, reqServerId);
        if (reqServerId !== sysPlayer.serverId) {
            getLogger('game').error('system player id !== req server id => ' + sysPlayer.serverId + ' !== ' + reqServerId);
        }

        const info = DBInfo.create().init(E_DBType.PlayerSnapshot, 0);
        const map = new HashMap<number, string>();

        for (let i = 0, keyIdx = 0; i < ids.length; i += 2, keyIdx++) {

            const serverId = ids[i] === 0 ? 0 : SDServer.getFinalServerId(ids[i]);
            const playerId = ids[i + 1];
            const isMyServer = serverId === 0 || serverId === sysPlayer.serverId;

            //本服
            if (isMyServer) {
                info.dbJsonData = null;
                info.mainKey = playerId;
                await DBUtils.load(this.app, session, info);
                if (info.dbJsonData) {
                    map.put(keyIdx, info.dbJsonData);
                }
                continue;
            }

            //跨服
            try {
                const jsonv = await this.app.rpc.game.GameRemote.getPlayerSnapshot(session, serverId, playerId);
                if (jsonv) {
                    map.put(keyIdx, jsonv);
                }
            }
            catch {
                //服务器没开
            }
        }

        info.destroy();

        return {
            c: 0,
            ks: map.getKeys(),
            vs: map.getValues(),
            ids: ids
        };
    }
}