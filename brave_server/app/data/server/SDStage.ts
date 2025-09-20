import { Application, FrontendOrBackendSession } from "pinus";
import { MathUtils } from "../../api/math/MathUtils";
import { E_BattleReportType } from "../defs/battle/E_BattleReportType";
import { E_DropFromType } from "../defs/item/E_DropFromType";
import { E_ItemType } from "../defs/item/E_ItemType";
import { E_MissionEventType } from "../defs/mission/E_MissionEventType";
import { E_BattleAttr } from "../defs/server_fight/E_BattleAttr";
import { E_Camp } from "../defs/server_fight/E_Camp";
import { E_StageGlobal } from "../defs/stage/E_StageGlobal";
import { CDMonster } from "../excel/CDMonster";
import { CDStage } from "../excel/CDStage";
import { CDStageGlobal } from "../excel/CDStageGlobal";
import { CDStageMainChapter } from "../excel/CDStageMainChapter";
import { CDUnit } from "../excel/CDUnit";
import { CEStage } from "../excel_extend/CEStage";
import { BattleReport } from "../struct/BattleReport";
import { Player } from "../struct/Player";
import { SDBattle } from "./SDBattle";
import { CAN_DESTROY_DROP_CONFIG, SDDrop } from "./SDDrop";
import { SDHandBook } from "./SDHandBook";
import { SDMission } from "./SDMission";
import { SDRank } from "./SDRank";


/**
 * 数据-关卡
 */
export abstract class SDStage {


    /**
     * 是否开启
     * @param player 
     * @param id 
     * @returns 
     */
    public static isPointOpen(player: Player, id: number): boolean {
        return player.battleStage.battleStageMaxId >= id;
    }


    /**
     * 是否可设置为挂机
     * @param player 
     * @param id 
     */
    public static isCanHangeup(player: Player, id: number): boolean {
        return player.battleStage.battleStageMaxId >= id;
    }


    /**
    * 是否当前挂机
    * @param player 
    * @param id 
    * @returns 
    */
    public static isHangeUp(player: Player, id: number): boolean {
        return player.battleStage.hangUpStageId === id;
    }


    /**
     * 主线关卡序号
     * @param player 
     */
    public static getMainStageIndex(player: Player): number {
        const list = CEStage.chapterStage.getValues();
        const selStageID = player.battleStage.battleStageId;
        let idx = 0;

        for (let i = 0, len = list.length; i < len; i++) {
            const vs = list[i].getValues();
            for (let j = 0, len2 = vs.length; j < len2; j++) {
                const vs2 = vs[j];
                for (let k = 0, len3 = vs2.length; k < len3; k++) {
                    if (vs2[k] === selStageID) {
                        return idx;
                    }
                    idx++;
                }
            }
        }

        return 0;
    }


    /**
     * 当前章节（相当于难度）
     * @param player 
     * @returns 
     */
    public static getMainStageChapter(player: Player): number {
        const stageId = player.battleStage.battleStageId;
        const config = CDStage.getData(stageId);
        const mainChapterConfig = CDStageMainChapter.getData(config.chapter);
        return mainChapterConfig.preChapter + 1;
    }


    /**
     * 当前页序号（相当于难度）
     * @param player 
     * @returns 
     */
    public static getMainStagePageIndex(player: Player): number {
        const stageId = player.battleStage.battleStageId;
        const config = CDStage.getData(stageId);
        const mainChapterConfig = CDStageMainChapter.getData(config.chapter);
        const chapter = mainChapterConfig.preChapter + 1;
        const chapterMap = CEStage.chapterStage.get(chapter);
        const pageList = chapterMap.getValues();

        for (let i = 0, len = pageList.length; i < len; i++) {
            if (pageList[i].indexOf(stageId) >= 0) {
                return i;
            }
        }

        return -1;
    }




    //client-export-end (客户端以下代码不导出)


    /**
     * 初始化
     * @param app 
     * @param session
     * @param player 
     */
    public static async createInit(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        player.battleStage.battleStageId = 1;
        await this.gotoNewMaxStage(app, session, player, player.battleStage.battleStageId, player.playerInfo.createTime, true);
    }


    /**
     * 获取战报
     * @param player 
     * @param reportType 
     * @returns 
     */
    public static battleReport(
        player: Player,
        reportType: E_BattleReportType
    ) {

        const report = SDBattle.commonStage(player, reportType, player.battleStage.battleStageId, player.battleStage.killed);

        if (!(report instanceof BattleReport)) {
            return report;
        }

        //图鉴
        if (report.info.monsterId) {
            const monsterConfig = CDMonster.getData(report.info.monsterId);
            const unitConfig = CDUnit.getData(monsterConfig.unitID);
            if (unitConfig && unitConfig.handBookid) {
                SDHandBook.checkId(player, E_ItemType.Monster, unitConfig.id);
            }
        }

        return report;
    }


    /**
     * 战斗校验
     * @param player 
     * @param session
     * @param battleAttrs 
     * @param report 
     * @param nowTime
     * @returns 
     */
    public static async battleVerify(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        battleAttrs: number[],
        report: BattleReport,
        nowTime: number
    ) {

        //任务
        SDMission.addSaveEventCount(player, E_MissionEventType.INS_MAIN, 1);

        const info = report.info;
        const stageId = info.stageId;
        const isBoss = info.isBoss;
        const stageConfig = CDStage.getData(stageId);
        const needKillMonsterNum = SDBattle.getStageMonsterNum(player, stageConfig);

        //战斗失败
        const win = battleAttrs[E_BattleAttr.WinCamp] === E_Camp.Left;
        if (!win) {
            const num = player.battleStage.killed;
            const delNum = CDStageGlobal.getData(E_StageGlobal.FaildDelMonsterKillNum).value;
            const have = MathUtils.clamp(num - delNum, 0, needKillMonsterNum);
            player.battleStage.killed = have;

            //返回
            return {
                c: 0
            };
        }

        SDMission.addSaveEventCount(player, E_MissionEventType.MONSTER_KILLED, 1);

        const reportType = battleAttrs[E_BattleAttr.REPORT_TYPE];

        //掉落奖励
        const dropInfo = SDDrop.givePlayerDefaultDrop(player, isBoss ? stageConfig.bossReward : stageConfig.monsterReward, 1, E_DropFromType.Common, CAN_DESTROY_DROP_CONFIG);

        //状态变化
        if (isBoss) {
            const bs = player.battleStage;
            bs.killed = 0;

            const nextConfig = CEStage.getNextStage(stageId);
            const ok = SDBattle.canEnterNextStage(player, reportType, nextConfig);
            if (ok) {
                bs.battleStageId = nextConfig.id;
                await this.gotoNewMaxStage(app, session, player, nextConfig, nowTime, true);
            }
        }
        else {
            const num = MathUtils.clamp(player.battleStage.killed + 1, 0, needKillMonsterNum);
            player.battleStage.killed = num;
        }

        return dropInfo;
    }


    /**
     * 到达新关卡
     * @param app 
     * @param session
     * @param player 
     * @param stage 
     * @param nowTime 
     * @param resetHangUp 
     * @returns 
     */
    public static async gotoNewMaxStage(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        stage: CDStage | number,
        nowTime: number,
        resetHangUp: boolean
    ) {

        const config = (stage instanceof CDStage) ? stage : CDStage.getData(stage);
        if (!config || config.id < player.battleStage.battleStageMaxId) {
            return;
        }

        player.battleStage.battleStageMaxId = config.id;
        if (resetHangUp) {
            player.battleStage.hangUpStageId = config.id;
        }

        //激活活动
        if (config.activityTigger > 0
            && 0 === player.activity.getConditionTrigger(config.activityTigger)) {
            player.activity.putConditionTrigger(config.activityTigger, nowTime);
        }

        //更新排行榜
        await SDRank.updateRank(app, session, player, SDRank.RANK_NAME_MainChapter, config.id, true);
    }
}