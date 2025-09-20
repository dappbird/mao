import { IAsync } from "../../../api/event/IAsync";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { SuspendTip } from "../../com/SuspendTip";
import { BattleLogicNode } from "../BattleLogicNode";
import { WndBattleReplay } from "../record/WndBattleRecord";
import { BattleCommon } from "./BattleCommon";


/**战斗-回放 */
export class BattleReplay extends BattleCommon {

    public constructor(cb: (battleLogic: BattleLogicNode) => void) {
        super(E_BattleReportType.Replay, cb);

        //战报请求
        IAsync.on(BattleLogicNode.BATTLE_REPORT_LOADED_EVENT_NAME, this, (logic: BattleLogicNode, success: boolean) => {
            if (logic !== this.battleLogic) {
                return;
            }
            if (!success) {
                WndMgr.close(WndBattleReplay);
                SuspendTip.add('战斗回放请求失败，请稍后重试！');
            }
            return true;
        });

        //战斗结果展示
        IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, (logic: BattleLogicNode) => {
            if (logic !== this.battleLogic) {
                return;
            }
            WndMgr.close(WndBattleReplay);
            return true;
        });
    }
}