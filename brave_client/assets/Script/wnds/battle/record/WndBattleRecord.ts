import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { Wnd } from "../../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { BattleLogicNode } from "../BattleLogicNode";
import { BattleReplay } from "../types/BattleReplay";



/**战斗回放 */
export class WndBattleReplay extends Wnd {


    protected constructor() {
        super();
        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);
    }


    public init(battleId: number): void {
        //战斗界面
        const battleNode = new BattleReplay((logic: BattleLogicNode) => {
            logic.replayBattleId = battleId;
            this.fullScreen = true;
            WndMgr.update(false);
        });
        battleNode.zIndex = 1;
        this.addChild(battleNode);
    }
}