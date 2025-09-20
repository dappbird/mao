import { CDRankArenaReward } from "../excel/CDRankArenaReward";


/**
 * 扩展-竞技场奖励
 */
export abstract class CERankArenaReward {



    /**初始化 */
    public static init(): void {

    }


    /**
     * 获取世界boss奖励
     * @param index 排名
     */
    public static getRankIndexReward(index: number): CDRankArenaReward {
        const vs = CDRankArenaReward.datas.getValues();
        for (let i = 0, len = vs.length; i < len; i++) {
            const config = vs[i];
            if (index >= config.rankLow && (index <= config.rankUp || -1 === config.rankUp)){
                return config;
            }
        }
        return index >= 0 ? vs[vs.length - 1] : vs[0];
    }
}