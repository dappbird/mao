import { IAsync } from "../../../api/event/IAsync";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { MyServer } from "../../../data/MyServer";
import { WndBattleResult } from "../../battleResult/WndBattleResult";
import { SuspendTip } from "../../com/SuspendTip";
import { WndWorldBossBattle } from "../../world_boss/WndWorldBossBattle";
import { BattleLogicNode } from "../BattleLogicNode";
import { BattleCommon } from "./BattleCommon";


/**战斗-世界boss */
export class BattleWorldBoss extends BattleCommon {

    public constructor(cb: (battleLogic: BattleLogicNode) => void) {
        super(E_BattleReportType.WorldBoss, cb);

        //战报请求
        IAsync.on(BattleLogicNode.BATTLE_REPORT_LOADED_EVENT_NAME, this, (logic: BattleLogicNode, success: boolean) => {
            if (logic !== this.battleLogic) {
                return;
            }
            if (!success) {
                WndMgr.close(WndWorldBossBattle);
                SuspendTip.add('世界Boss战报请求失败，请稍后重试！');
            }
            return true;
        });
        //战斗结果展示
        IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, (logic: BattleLogicNode, success: boolean, code: number, drop: string, isWin) => {
            if (logic !== this.battleLogic) {
                return;
            }
            WndMgr.close(WndWorldBossBattle);
            WndBattleResult.open(drop, isWin, E_BattleReportType.WorldBoss, logic);
            return true;
        });
    }
}