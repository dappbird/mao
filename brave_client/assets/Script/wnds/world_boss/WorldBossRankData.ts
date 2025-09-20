import { IAsync } from "../../api/event/IAsync";
import { HashMap } from "../../api/struct/HashMap";
import { WorldBossSnapshotClient } from "../../data/struct/WorldBossSnapshotClient";
import { Proto } from "../../proto/Proto";


/**
 * 世界boss数据
 */
export abstract class WorldBossRankData {
    /**切换标签事件 */
    public static readonly DATA_UPDATE_EVENT_NAME = 'WorldBossRankData_DATA_UPDATE_EVENT_NAME';
    /**排行榜数据 */
    public static readonly rankData = new HashMap<number, WorldBossSnapshotClient>();
    /**自己排名 */
    public static selfIndex = -1;
    /**总排名数量 */
    public static rankCount = 0;

    /**
     * 请求排行榜数据
     * @param startIndex 
     * @param endIndex 
     * @param self 
     * @param count 
     * @param cb 
     */
    public static reqRank(startIndex: number, endIndex: number, self = true, count = true, cb?: Function): void {
        IAsync.on(Proto.reqWorldBossRank(startIndex, endIndex, self, count), this, (code: number, startIndex: number, endIndex: number, snapshotList: WorldBossSnapshotClient[], selfIndex: number, allCount: number) => {
            if (0 === code) {
                if (self) {
                    this.selfIndex = selfIndex;
                }
                if (count) {
                    this.rankCount = allCount;
                }
                for (let i = 0, len = snapshotList.length; i < len; i++) {
                    const oldv = this.rankData.put(i + startIndex, snapshotList[i]);
                    if (oldv && oldv !== snapshotList[i]) {
                        oldv.destroy();
                    }
                }
                IAsync.dispatch(WorldBossRankData.DATA_UPDATE_EVENT_NAME, startIndex, endIndex);
            }
            cb && cb(code === 0);
            return true;
        });
    }


    /**
     * 清空数据
     * @param keep3 保留前3名
     */
    public static clearData(keep3 = false): void {
        const ks = this.rankData.getKeys();
        const vs = this.rankData.getValues();

        let list: WorldBossSnapshotClient[] = null;
        if (keep3) {
            list = [];
        }

        for (let i = vs.length - 1; i >= 0; i--) {
            if (keep3 && ks[i] <= 2) {
                list[ks[i]] = vs[i];
            }
            else {
                vs[i].destroy();
            }
        }
        this.rankData.clear();

        if (keep3) {
            for (let i = 0; i < 3; i++) {
                if (list[i]) {
                    this.rankData.put(i, list[i]);
                }
            }
        }
    }
}