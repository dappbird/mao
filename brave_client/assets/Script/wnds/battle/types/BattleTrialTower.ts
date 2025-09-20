import { IAsync } from "../../../api/event/IAsync";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { WndBattleResult } from "../../battleResult/WndBattleResult";
import { SuspendTip } from "../../com/SuspendTip";
import { WndConfirmDialog } from "../../com/WndConfirmDialog";
import { WndTrialTowerBattle } from "../../trial_tower/WndTrialTowerBattle";
import { BattleLogicNode } from "../BattleLogicNode";
import { BattleCommon } from "./BattleCommon";


/**战斗-试练塔 */
export class BattleTrialTower extends BattleCommon {

    public constructor(cb: (battleLogic: BattleLogicNode) => void) {
        super(E_BattleReportType.TrialTower, cb);

        //战报请求
        IAsync.on(BattleLogicNode.BATTLE_REPORT_LOADED_EVENT_NAME, this, (logic: BattleLogicNode, success: boolean) => {
            if (logic !== this.battleLogic) {
                return;
            }
            if (!success) {
                SuspendTip.add('试炼塔战报请求失败，请稍后重试！');
                WndMgr.close(WndTrialTowerBattle);
            }
            return true;
        });

        //战斗结果展示
        IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this,
            (logic: BattleLogicNode, success: boolean, code: number, drop: string, isWin: boolean, isBoss: boolean) => {
                if (logic !== this.battleLogic) {
                    return;
                }

                //成功了要判定是否是boss
                if (success && isWin) {
                    if (!isBoss) {
                        //不是boss战，需要继续下一场
                        return;
                    }
                }

                WndMgr.close(WndTrialTowerBattle);
                let dialog = WndMgr.getWindowsByClass(WndConfirmDialog);
                if (dialog) {
                    dialog.close();
                }
                WndBattleResult.open(drop, isWin, E_BattleReportType.TrialTower);
                return true;
            }
        );
    }
}