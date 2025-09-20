import { IAsync } from "../../../api/event/IAsync";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { WndArenaBattle } from "../../arena/WndArenaBattle";
import { WndArenaBattleResult } from "../../arena/WndArenaBattleResult";
import { WndBattleResult } from "../../battleResult/WndBattleResult";
import { SuspendTip } from "../../com/SuspendTip";
import { BattleLogicNode } from "../BattleLogicNode";
import { BattleCommon } from "./BattleCommon";


/**战斗-竞技场 */
export class BattleArena extends BattleCommon {

    public constructor(cb: (battleLogic: BattleLogicNode) => void) {
        super(E_BattleReportType.Arena, cb);

        //战报请求
        IAsync.on(BattleLogicNode.BATTLE_REPORT_LOADED_EVENT_NAME, this, (logic: BattleLogicNode, success: boolean) => {
            if (logic !== this.battleLogic) {
                return;
            }
            if (!success) {
                WndMgr.close(WndArenaBattle);
                SuspendTip.add('竞技场战报请求失败，请稍后重试！');
            }
            return true;
        });

        //战斗结果展示
        IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, (logic: BattleLogicNode, success: boolean, code: number, drop: string, isWin, isBoss, arenaData: any) => {
            if (logic !== this.battleLogic) {
                return;
            }

            WndMgr.close(WndArenaBattle);
            WndArenaBattleResult.open(drop, isWin, arenaData);
            return true;
        });
    }
}