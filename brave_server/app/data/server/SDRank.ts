import { Application, FrontendOrBackendSession } from "pinus";
import { Player } from "../struct/Player";


/**
 * 数据-排行榜
 */
export abstract class SDRank {
    /**排行名次 */
    public static readonly RANK_COUNT = 100;
    /**排行榜名-战力 */
    public static readonly RANK_NAME_FightScore = 'FightScoreRank';
    /**排行榜名-主线关卡 */
    public static readonly RANK_NAME_MainChapter = 'MainChapterRank';

    //client-export-end (客户端以下代码不导出)


    /**
     * 更新排行榜
     * @param app 
     * @param player 
     * @param rankName 
     * @param score 
     * @param rev 排行榜分数从高到低-默认true
     */
    public static async updateRank(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        rankName: string,
        score: number,
        rev = true
    ) {

        const rankCount = this.RANK_COUNT;
        const serverId = player.server.serverId;
        const count = await app.rpc.data.RedisUtils.zcard(session, serverId, rankName);

        if (count >= rankCount) {
            if (rev) {
                const infos = await app.rpc.data.RedisUtils.zrevrange(session, serverId, rankName, rankCount, rankCount, true);
                if (infos.length > 1) {
                    const miniScore = Number(infos[1]);
                    if (miniScore >= score) {
                        return;         //比最低分分数低
                    }
                }
            }
            else {
                const infos = await app.rpc.data.RedisUtils.zrange(session, serverId, rankName, rankCount, rankCount, true);
                if (infos.length > 1) {
                    const maxScore = Number(infos[1]);
                    if (maxScore < score) {
                        return;         //比最高分分数高
                    }
                }
            }
        }

        await app.rpc.data.RedisUtils.zadd(session, serverId, rankName, score, player.playerId + '');

        //限制个数
        if (count >= rankCount - 1) {
            const count = await app.rpc.data.RedisUtils.zcard(session, serverId, rankName);
            if (count > rankCount) {
                if (rev) {
                    await app.rpc.data.RedisUtils.zremrangebyrank(session, serverId, rankName, 0, rankCount - count);
                }
                else {
                    await app.rpc.data.RedisUtils.zremrangebyrank(session, serverId, rankName, rankCount, -1);
                }
            }
        }
    }
}