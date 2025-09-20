import { Application } from "pinus";
import { ITimer } from "../../api/timer/ITimer";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_ItemID } from "../defs/item/E_ItemID";
import { E_StageGlobal } from "../defs/stage/E_StageGlobal";
import { CDHangUp } from "../excel/CDHangUp";
import { CDStage } from "../excel/CDStage";
import { CDStageGlobal } from "../excel/CDStageGlobal";
import { CEDrop } from "../excel_extend/CEDrop";
import { CEHandUp } from "../excel_extend/CEHangUp";
import { GameStage } from "../struct/GameStage";
import { Player } from "../struct/Player";
import { SDDrop } from "./SDDrop";
import { SDStage } from "./SDStage";


/**挂机时间节点 */
export const HANG_UP_TIMES = [
    0,
    E_TimeConfig.Hour * 1,
    E_TimeConfig.Hour * 6,
    E_TimeConfig.Hour * 12
];


/**
 * 数据-挂机
 */
export abstract class SDHandUp {


    /**
     * 挂机奖励倒计时
     * @param player 
     * @param nowTime 
     * @returns 倒计时 <=0-要请求更新
     */
    public static getHangUpRewardCountDown(
        player: Player,
        nowTime = ITimer.getServerTime()
    ): number {
        const lt = player.battleStage.hangUpRewardUpdateTime;
        const nt = lt + E_TimeConfig.Minute - nowTime;                     //常规掉落
        if (nt > 0) {
            const dt = CEHandUp.miniUpdateDuraction;
            const ut = dt - ((nowTime - lt) % dt);     // + 1时间（+到100000产生一次掉落。。。）
            return nt < ut ? nt : ut;
        }
        return 0;
    }


    /**
     * 获取宝箱状态
     * @param player 
     * @param nowTime 
     */
    public static getHandUpBoxStatus(
        player: Player,
        nowTime = ITimer.getServerTime()
    ): number {
        const bt = HANG_UP_TIMES;
        const t = this.getHangUpTime(player, nowTime);
        for (let i = bt.length - 1; i >= 0; i--) {
            if (t >= bt[i]) {
                return i;
            }
        }
        return 0;
    }


    /**
     * 获取挂机时间
     * @param player 
     */
    public static getHangUpTime(
        player: Player,
        nowTime = ITimer.getServerTime()
    ): number {
        if (player) {
            const maxt = HANG_UP_TIMES[HANG_UP_TIMES.length - 1];
            let t = nowTime - player.battleStage.hangUpRewardLastGetTime;
            if (t > maxt) {
                t = maxt;
            }
            return t;
        }
        return 0;
    }


    //client-export-end (客户端以下代码不导出)


    /**
     * 创建初始化
     * @param app 
     * @param player 
     */
    public static createInit(app: Application, player: Player): void {
        const bs = player.battleStage;
        const nowTime = player.playerInfo.createTime;
        bs.hangUpStageId = bs.battleStageId;
        bs.hangUpRewardLastGetTime = nowTime;
        bs.hangUpRewardUpdateTime = nowTime;
        this.updateHangUpReward(player, nowTime);
    }


    /**
    * 登录
    * @param app 
    * @param player 
    */
    public static processLogin(app: Application, player: Player): void {
        this.updateHangUpReward(player, player.playerInfo.loginTime);
    }


    /**
     * 获取掉落奖励
     * @param player 
     * @param duraction -1-代表用现在的时间去算
     * @param nowTime 
     * @returns 
     */
    public static getHandUpReward(
        player: Player,
        duraction: number,
        nowTime: number,
        gs?: GameStage
    ): SDDrop {

        const bs = player.battleStage;
        const stageConfig = CDStage.getData(bs.hangUpStageId);

        const passTime = duraction >= 0 ? duraction : this.getHangUpTime(player, nowTime || ITimer.getServerTime());
        const passMinute = Math.floor(passTime / E_TimeConfig.Minute);
        const drop = SDDrop.create();

        //常规奖励
        {
            const num1 = Math.floor(stageConfig.outputExp * passMinute);
            const num2 = Math.floor(stageConfig.outputGold * passMinute);
            const num3 = Math.floor(stageConfig.outputStone * passMinute);
            if (num1 > 0) {
                const config = CDStageGlobal.getData(E_StageGlobal.HandUpDrop1);
                SDDrop.addDropInfoItem(config ? config.value : E_ItemID.Exp, num1, drop);
            }
            if (num2 > 0) {
                const config = CDStageGlobal.getData(E_StageGlobal.HandUpDrop2);
                SDDrop.addDropInfoItem(config ? config.value : E_ItemID.Copper, num2, drop);
            }
            if (num3 > 0) {
                const config = CDStageGlobal.getData(E_StageGlobal.HandUpDrop3);
                SDDrop.addDropInfoItem(config ? config.value : E_ItemID.Steel, num3, drop);
            }
        }

        //掉落组
        const hangUpStageIdx = SDStage.getMainStageIndex(player);
        const vs = CDHangUp.datas.getValues();

        do {
            if (vs.length === 0) {
                break;
            }

            //配置
            let config = vs[0];
            for (let i = vs.length - 1; i >= 0; i--) {
                if (hangUpStageIdx >= vs[i].limitLevel) {
                    config = vs[i];
                    break;
                }
            }

            if (config.id !== gs.hangUpConfigId) {
                gs.clearHangUpDropCountMap();       //id都不一样就完全重新生成
                gs.hangUpConfigId = config.id;
            }
            else {
                drop.addFromDropContent(player, gs.hangUpReward, false, true);          //把原来的掉落拷贝过来
            }

            //索引
            const timeList = config.dropTime;
            for (let i = 0, len = timeList.length; i < len; i++) {
                const dropId = config.dropPool[i];
                if (!dropId) {
                    continue;
                }
                const count = Math.floor(passTime / E_TimeConfig.Second) * timeList[i];
                const dropCount = Math.floor(count / CEHandUp.RATIO_BASE);
                const done = gs.getHangUpDropCount(i);
                if (dropCount > done) {
                    const dropList = CEDrop.getDropConfigListByGroupId(player, dropId, dropCount - done);
                    SDDrop.processDrop(player, dropList, drop);
                    gs.putHangUpDropCount(i, dropCount);
                }
            }
        } while (false);

        return drop;
    }


    /**
     * 更新挂机奖励
     * @param player 
     * @param nowTime 
     */
    public static updateHangUpReward(
        player: Player,
        nowTime = ITimer.getServerTime()
    ): void {

        //还没到更新时间
        if (this.getHangUpRewardCountDown(player, nowTime) > 0) {
            return;
        }

        const bs = player.battleStage;
        const drop = this.getHandUpReward(player, -1, nowTime, bs);

        bs.hangUpRewardUpdateTime = nowTime;
        bs.hangUpReward.resetProperty();
        drop.copyToDropContent(player, bs.hangUpReward);
        drop.destroy();
    }
}