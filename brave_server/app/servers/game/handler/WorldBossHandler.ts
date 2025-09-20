import { Application, BackendSession } from "pinus";
import { DBInfo } from "../../../data/database/DBInfo";
import { DBUtils } from "../../../data/database/DBUtils";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDWorldBoss } from "../../../data/server/SDWorldBoss";
import { Player } from "../../../data/struct/Player";
import { PlayerSnapshot } from "../../../data/struct/PlayerSnapshot";
import { WorldBossSnapshotClient } from "../../../data/struct/WorldBossSnapshotClient";



export default function (app: Application) {
    return new WorldBossHandler(app);
}


/**
 * 世界boss
 */
export class WorldBossHandler {
    constructor(private app: Application) {
    }


    /**
     * 创建邮件
     * @param msg 
     * @param session 
     * @returns 
     */
    public async createMail(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            SDWorldBoss.createMail(player);
            return {
                c: 0
            };
        });
    }


    /**
    * 更新世界boss信息
    * @param msg 
    * @param session 
    * @returns 
    */
    public async updateInfo(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            await SDWorldBoss.updateTimeStamp(this.app, player);
            return {
                c: 0
            };
        });
    }


    /**
     * 获取排行榜名次
     * @param msg 
     * @param session 
     * @returns 
     */
    public async rank(msg: any, session: BackendSession) {

        return await SDPlayer.lockSelfProcess(this.app, session, async (myplayer: Player) => {

            const needSelfIndex = msg.self === 1 || msg.self === true; //需要知道自己的排名信息
            const needCount = msg.count === 1 || msg.count === true;

            const startIndex: number = msg.startIndex;
            const endIndex: number = msg.endIndex;

            const rankName = SDWorldBoss.RANK_NAME;
            const rankCount = SDWorldBoss.RANK_COUNT;
            const serverId = myplayer.server.serverId;

            const infos = await this.app.rpc.data.RedisUtils.zrevrange(session, serverId, rankName, startIndex, endIndex, true);
            const list: string[] = [];
            const r = {
                c: 0,
                startIndex: startIndex,
                endIndex: endIndex,
                index: -1,
                count: 0,
                list: list
            };

            if (needSelfIndex) {
                const selfIdx = await this.app.rpc.data.RedisUtils.zrevrank(session, serverId, rankName, session.uid);
                r.index = selfIdx >= rankCount ? -1 : selfIdx;
            }

            if (needCount) {
                r.count = await this.app.rpc.data.RedisUtils.zcard(session, serverId, rankName);
                if (r.count > rankCount) {
                    r.count = rankCount;
                }
            }

            const loadData = DBInfo.create();
            const clientSnapshot = WorldBossSnapshotClient.create();
            const playerSnapshot = PlayerSnapshot.create();

            for (let i = 0, len = infos.length; i < len; i += 2) {
                const playerId = Number(infos[i]);
                const score = Number(infos[i + 1]);

                loadData.dbJsonData = null;        //故意置空来加载信息
                loadData.init(E_DBType.PlayerSnapshot, playerId);
                await DBUtils.load(this.app, session, loadData);
                playerSnapshot.parse(loadData.dbJsonData);

                clientSnapshot.player.parse(playerSnapshot);
                clientSnapshot.maxScore = score;
                list.push(clientSnapshot.stringify(true));
            }

            playerSnapshot.destroy();
            clientSnapshot.destroy();
            loadData.destroy();

            return r;
        });
    }
}