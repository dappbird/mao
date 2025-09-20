import { IAsync } from "../../api/event/IAsync";
import { E_Date } from "../../api/timer/E_Date";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_ArenaGlobal } from "../../data/defs/arena/E_ArenaGlobal";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { CDArenaGlobal } from "../../data/excel/CDArenaGlobal";
import { CDItem } from "../../data/excel/CDItem";
import { CDMission } from "../../data/excel/CDMission";
import { CDRankArenaReward } from "../../data/excel/CDRankArenaReward";
import { MyServer } from "../../data/MyServer";
import { SDActivity, SDActivityStatus } from "../../data/server/SDActivity";
import { SDArena } from "../../data/server/SDArena";
import { ArenaClientHistory } from "../../data/struct/ArenaClientHistory";
import { ArenaRecord } from "../../data/struct/ArenaRecord";
import { Pet } from "../../data/struct/Pet";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndIconUtils } from "../utils/WndIconUtils";




export abstract class WndArenaTool {
    /**卷轴ID */
    public static readonly useItemID = E_ItemID.ArenaBattleReel;
    /**已存在的战斗记录ID */
    public static existIds: number[] = [];
    /**已存在的战斗记录缓存 */
    public static arenaRecordData: ArenaRecord[] = [];



    /**标题 */
    public static getTitleStr(): string {
        let t = LanguageUtils.getV(1602);
        return t;
    }


    /**我的积分and排名 0排名  1积分 */
    public static getMyRankAndJifenByType(type: number): number | string[] {
        let l = null;
        let p = null;
        if (type === 0) {
            l = LanguageUtils.getV(1611);
        } else {
            l = LanguageUtils.getV(1515);
            p = MyServer.sdPlayer.arena.arenaScore;
        }
        return [l, p];
    }


    /**赛季时间 */
    public static getSaijiTime(): string {
        let l = LanguageUtils.getV(1601);
        const activityId = CDArenaGlobal.getData(E_ArenaGlobal.ActivityID).value;
        const status = SDActivityStatus.createNew();
        SDActivity.getOpenStatus(MyServer.sdPlayer, activityId, ITimer.getServerTime(), status);
        if (status.startTime <= 0) {
            return '';
        }
        let time = 0;
        if (status.exist) {
            let start = TimerUtils.getTimeDateZoneDsc(E_Date.Year, E_Date.Day, status.startTime)
            let end = TimerUtils.getTimeDateZoneDsc(E_Date.Year, E_Date.Day, status.endTime);
            return l + start + '--' + end;
        }

    }

    /**剩余购买次数 */
    public static getRemainTimes() {
        let FreeTime = CDArenaGlobal.getData(E_ArenaGlobal.ScrollBuyTime).value;
        let useTime = MyServer.sdPlayer.arena.dailyReelBuy;
        let remain = FreeTime - useTime;
        return remain;
    }

    /**今日是否可以免费挑战 */
    public static isFreeChallege() {
        let FreeTime = CDArenaGlobal.getData(E_ArenaGlobal.FreeTime).value;
        let useTime = MyServer.sdPlayer.arena.dailyChallenge;
        if (useTime >= FreeTime) {
            return false;
        }
        return true;
    }

    /**获取卷轴路径 */
    public static getJuanzhouIconPath(): string {
        let iconPath = WndIconUtils.getItemIconUrl(this.useItemID);
        return iconPath;
    }
    /**获取卷轴数量 */
    public static getJuanzhouNum(): string {
        let num = MyServer.sdPlayer.getItemNum(this.useItemID);
        return StringUtils.getBigNumberShow(num);
    }

    /**获取购买卷轴消耗道具 */
    public static getBuyJuanzhouUse(): (CDItem | number)[] {
        let useItemID = CDArenaGlobal.getData(E_ArenaGlobal.BuyReelCostItemId).value;
        let num = CDArenaGlobal.getData(E_ArenaGlobal.BuyReelCostItemNum).value;
        return [CDItem.getData(useItemID), num];
    }


    /**挑战次数奖励列表 */
    public static getMissionDt(): CDMission[] {
        let group = E_MissionGroup.Arena;
        let data = [];
        let datas = CDMission.datas.getValues();
        for (let i = 0; i < datas.length; ++i) {
            if (datas[i].group == group) {
                data.push(datas[i]);
            }
        }
        return data;
    }

    /**本赛季已挑战次数 */
    public static curChallengeNum(): number {
        let num = MyServer.sdPlayer.arena.challengeActive;
        return num;
    }

    /**到达挑战奖励目标 */
    public static getNextChallengeRewardNum(): number {
        let data = this.getMissionDt();
        for (let i = 0; i < data.length; ++i) {
            /**已挑战次数 */
            const useTimes = this.curChallengeNum();;
            let taskValue_1_1 = data[i].taskValue_1_1;
            if (useTimes <= taskValue_1_1) {
                return taskValue_1_1;
            }
        }
    }

    /**竞技场排行奖励*/
    public static getArenaRewardData(): CDRankArenaReward[] {
        let data: CDRankArenaReward[] = [];
        let v = CDRankArenaReward.datas.getValues();
        for (let i = 0; i < v.length; ++i) {
            data.push(v[i]);
        }

        return data;
    }


    /**
     * 获取挑战记录
     * @param cb 
     */
    public static recordData(cb: (data: ArenaRecord[]) => void): void {
        const curHistoryTime = SDArena.getCurrentArenaStartTime(MyServer.sdPlayer, ITimer.getServerTime());       //当前赛季的开始时间
        const his = MyServer.sdPlayer.arena.getHistory(curHistoryTime);
        if (!his) {
            cb && cb(null);
            return;
        }

        const ids = his.getBattleValues();
        const newIds = [];
        for (let i = 0; i < ids.length; i++) {
            if (!this.existIds || -1 === this.existIds.indexOf(ids[i])) {
                this.existIds.push(ids[i]);
                newIds.push(ids[i]);
            }
        }

        IAsync.on(Proto.reqArenaGetHistory(newIds), this, (code: number, data: ArenaClientHistory) => {
            if (code === 0) {
                /**战斗记录 */
                let arenaRecordData = data.getRecordValues();
                for (let i = 0; i < arenaRecordData.length; ++i) {
                    this.arenaRecordData.push(arenaRecordData[i]);
                }
                cb && cb(this.arenaRecordData);
            }
            else {
                cb && cb(null);
            }
            return true;
        });
    }

    /**获取制定阵位的宠物 */
    public static getPosPet(pos: number): Pet {
        const ap = MyServer.sdPlayer.arena;
        const vs = ap.getPetValues();
        const idx = vs.indexOf(pos);

        if (-1 === idx) {
            return null;
        }

        const ks = ap.getPetKeys();
        const pet = MyServer.sdPlayer.petManager.getPet(ks[idx]);
        return pet;
    }
}