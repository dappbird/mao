import { IAsync } from "../../../api/event/IAsync";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { E_StageType } from "../../../data/defs/stage/E_StageType";
import { CDStage } from "../../../data/excel/CDStage";
import { MyServer } from "../../../data/MyServer";
import { SDBattle } from "../../../data/server/SDBattle";
import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { WndpassChapterReward } from "../../battleResult/WndpassChapterReward";
import { SuspendTip } from "../../com/SuspendTip";
import { HallAutoOpenCheck } from "../../hall/HallAutoOpenCheck";
import { MainStageInfoLayer } from "../../hall/MainStageInfoLayer";
import { RandomEventLayer } from "../../hall/RandomEventLayer";
import { BattleLogicNode } from "../BattleLogicNode";
import { BattleCommon } from "./BattleCommon";


/**战斗-主线 */
export class BattleMainStage extends BattleCommon {



    public constructor(cb: (battleLogic: BattleLogicNode) => void) {
        super(E_BattleReportType.MainStage, cb);

        this.battleLogic.reportRetryMaxTime = -1;   //无限次重复

        //挂机信息 + 按钮
        const mainInfo = new MainStageInfoLayer();
        mainInfo.zIndex = BattleCommon.UI_ZINDEX;
        this.battleLogic.battleLayer.addChild(mainInfo);

        //随机事件
        const randomEvent = new RandomEventLayer();
        randomEvent.zIndex = BattleCommon.UI_ZINDEX;
        this.battleLogic.battleLayer.addChild(randomEvent);

        //强制更新战报
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleReportHaveToUpdate), this, () => {
            this.battleLogic.initReqReport();
        });


        const getStageID = () => {
            const bd = this.battleLogic.curBattle;
            if (!bd) {
                return 0;
            }
            const info = bd.db.report.info;
            const stageID = info.stageId;
            return stageID;
        };

        const getKilled = () => {
            const bd = this.battleLogic.curBattle;
            if (!bd) {
                return 0;
            }
            const info = bd.db.report.info;
            const killed = info.killCount;
            return killed;
        };

        const getStageConfig = () => {
            const stageID = getStageID();
            const stageConfig = CDStage.getData(stageID);
            return stageConfig;
        };


        //循环战斗
        IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, (logic: BattleLogicNode, success, code, drop) => {
            if (logic === this.battleLogic) {
                if (!logic.battleWin) {
                    let l = LanguageUtils.getV(5200901);
                    SuspendTip.add(l);
                }
                else {
                    const stageConfig = getStageConfig();
                    if (stageConfig) {
                        const monsterNum = SDBattle.getStageMonsterNum(MyServer.sdPlayer, stageConfig);
                        const killed = getKilled();
                        if (killed === monsterNum && stageConfig.type == E_StageType.Main) {
                            WndpassChapterReward.open(drop)
                        }
                    }
                }
                logic.initReqReport();
            }
        });

        HallAutoOpenCheck.init();
    }
}