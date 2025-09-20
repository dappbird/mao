import { IAsync } from "../../../api/event/IAsync";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { BattleLayer } from "../BattleLayer";
import { BattleLogicNode } from "../BattleLogicNode";
import { BattleTopLayer } from "../BattleTopLayer";


/**战斗-基础 */
export class BattleCommon extends cc.Node {
    /**UI显示层级 */
    public static readonly UI_ZINDEX = 99;

    /**关联的战斗逻辑 */
    public battleLogic: BattleLogicNode = null;


    public constructor(rt: E_BattleReportType, cb?: (battleLogic: BattleLogicNode) => void) {
        super();
        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);

        const logic = this.battleLogic = new BattleLogicNode(rt);
        logic.zIndex = 1;
        this.addChild(logic);

        //顶部显示
        if (rt !== E_BattleReportType.MainStage) {
            BattleTopLayer.create(this, logic);
        }

        if (cb) {
            IAsync.on(BattleLayer.BATTLE_MAP_LOADED_EVENT_NAME, this, (logic2: cc.Node) => {
                if (logic === logic2) {
                    cb(logic);
                    return true;
                }
            });
        }
    }
}