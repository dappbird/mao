import { ITimer } from "../api/timer/ITimer";
import { TimerUtils } from "../api/timer/TimerUtils";
import { Proto } from "../proto/Proto";
import { ProtoUtils } from "../proto/ProtoUtils";
import { E_MissionType } from "./defs/mission/E_MissionType";
import { MyServer } from "./MyServer";
import { SDActivity } from "./server/SDActivity";
import { SDArena } from "./server/SDArena";
import { SDLottery } from "./server/SDLottery";
import { SDMailBox } from "./server/SDMailBox";
import { SDMission } from "./server/SDMission";
import { SDShop } from "./server/SDShop";
import { SDTrainTower } from "./server/SDTrialTower";
import { SDWorldBoss } from "./server/SDWorldBoss";
import { Player } from "./struct/Player";


/**
 * 数据更新管理
 */
export abstract class DataUpdateCtrl {

    /**检测函数 */
    private static checkFuncs: Function[] = [];

    /**
    * 停止
    */
    public static stop(): void {
        ITimer.clear(this, this.checkLoop);
    }


    /**初始化 */
    public static init(): void {
        this.stop();
        ITimer.loop(333, this, this.checkLoop);
        if (this.checkFuncs.length > 0) {
            return;
        }

        this.checkFuncs.push(
            this.checkMission,
            this.checkWorldBoss,
            this.checkMail,
            this.checkTrialTower,
            this.checkShop,
            this.checkLottery,
            this.checkActivity,
            this.checkArena
        );
    }


    /**循环 */
    private static checkLoop(): void {
        const player = MyServer.sdPlayer;
        if (!player) {
            return;
        }

        if (!MyServer.isOnLine) {
            return;
        }

        const nowTime = ITimer.getServerTime();
        for (let i = 0, len = this.checkFuncs.length; i < len && ProtoUtils.isIdle(); i++) {
            this.checkFuncs[i].call(this, player, nowTime);
        }
    }


    /**
     * 试练塔
     * @param player 
     * @param nowTime 
     */
    private static checkTrialTower(player: Player, nowTime: number): void {
        if (SDTrainTower.isSkipDay(player)) {
            Proto.reqTrialTowerUpdate();
        }
    }


    /**
    * 世界boss
    * @param player 
    * @param nowTime 
    */
    private static checkWorldBoss(player: Player, nowTime: number): void {
        const newStart = TimerUtils.getDayZeroTime(nowTime);
        if (player.worldBoss.timeStamp !== newStart) {
            Proto.reqWorldBossUpdateInfo();
            return;
        }
        if (SDWorldBoss.isNeedReqCreateMail(player)) {
            Proto.reqWorldBossCreateMail();
            return;
        }
    }


    /**
     * 任务更新
     * @param player 
     * @param nowTime 
     */
    private static checkMission(player: Player, nowTime: number): void {
        const mission = player.mission;
        for (let missionType = E_MissionType.None + 1; missionType < E_MissionType.EnumCount; missionType++) {
            const saveTask = mission.getSaveTask(missionType);
            if (SDMission.isNeedClear(player, saveTask.time, nowTime, missionType)) {
                Proto.reqMissionUpdate();
                break;
            }
        }

        if (SDMission.checkActivityOpenClose(MyServer.sdPlayer, nowTime)) {
            Proto.reqMissionCheckActivity(SDMission.openActivityIdList, SDMission.closeActivityIdList);
        }
    }


    /**
    * 更新-商城
    * @param player 
    * @param nowTime 
    */
    private static checkShop(player: Player, nowTime: number): void {
        const t = SDShop.getReqUpdateCountDown(player, nowTime);
        if (t < 0 || (t > 0 && t < 10)) {
            Proto.reqShopUpdate();
        }
    }


    /**
     * 更新-邮件
     * @param player 
     * @param nowTime 
     */
    private static checkMail(player: Player, nowTime: number): void {
        const t = SDMailBox.getUpdateCountDown(player, nowTime);
        if (t < 0 || (t > 0 && t < 10)) {
            Proto.reqMailUpdate();
        }
    }


    /**
     * 更新-抽卡
     * @param player 
     * @param nowTime 
     */
    private static checkLottery(player: Player, nowTime: number): void {
        const t = SDLottery.getUpdateCountDown(player, nowTime);
        if (t < 0 || (t > 0 && t < 10)) {
            Proto.reqLotteryUpdate();
        }
    }


    /**
    * 更新-活动
    * @param player 
    * @param nowTime 
    */
    private static checkActivity(player: Player, nowTime: number): void {
        const t = SDActivity.getUpdateCountDown(player, nowTime);
        if (t < 0 || (t > 0 && t < 10)) {
            Proto.reqActivityUpdate();
        }
    }


    /**
     * 竞技场
     * @param player 
     * @param nowTime 
     */
    private static checkArena(player: Player, nowTime: number): void {
        if (SDArena.isNeedDailyUpdate(player, nowTime)) {
            Proto.reqArenaDailyUpdate();
            return;
        }
        if (SDArena.isNeedReqCreateMail(player)) {
            Proto.reqArenaCreateMail();
            return;
        }
    }
}