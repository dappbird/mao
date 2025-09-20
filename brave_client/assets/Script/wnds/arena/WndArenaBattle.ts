import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Wnd } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { Tween } from "../../api/tween/Tween";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { E_ArenaGlobal } from "../../data/defs/arena/E_ArenaGlobal";
import { E_ArenaPlayerType } from "../../data/defs/arena/E_ArenaPlayerType";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_StageGlobal } from "../../data/defs/stage/E_StageGlobal";
import { CDArenaGlobal } from "../../data/excel/CDArenaGlobal";
import { CDStageGlobal } from "../../data/excel/CDStageGlobal";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { BattleLogicNode } from "../battle/BattleLogicNode";
import { E_ClientBattleDataAttr } from "../battle/data/ClientBattleData";
import { BattleArena } from "../battle/types/BattleArena";
import { WndBattleResult } from "../battleResult/WndBattleResult";
import { WndConfirmDialog } from "../com/WndConfirmDialog";



/**
 * 战斗界面-竞技场
 */
export class WndArenaBattle extends Wnd {


    protected constructor() {
        super();
        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);
    }

    /**
     * 
     * @param enemyType 目标类型
     * @param enemyId 目标id
     */
    public init(enemyType: E_ArenaPlayerType, enemyId: number): void {

        //战斗界面
        const battleNode = new BattleArena((logic: BattleLogicNode) => {
            logic.enemyType = enemyType;
            logic.enemyId = enemyId;

            this.fullScreen = true;
            WndMgr.update(false);
        });
        battleNode.zIndex = 1;
        this.addChild(battleNode);

        //挑战信息界面
        Loader.loadRes('prefabs/trial_tower/trial_main_page', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 100;
            this.addChild(node);

            //初始化ui
            this.initUI(node, battleNode.battleLogic);

            //延迟出来
            node.opacity = 0;
            ITimer.once(60, node, () => {
                Tween.to(node, { opacity: 255 }, 1000);
            });
        });
    }


    /**
    * 初始化界面
    * @param node 
    * @param logic 
    */
    private initUI(root: cc.Node, logic: BattleLogicNode): void {
        const btn_giveup = NodeUtils.getChildByName(root, 'btn_giveup');
        const title = NodeUtils.getChildByName(root, 'title');
        btn_giveup.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1613);
        title.getComponent(cc.Label).string = LanguageUtils.getV(1612);
        Button.addDefaultListener(btn_giveup, () => {
            WndConfirmDialog.open(LanguageUtils.getV(533), LanguageUtils.getV(534), (r: number) => {
                if (1 === r && !this.destroyed) {
                    this.close();
                }
            });
        });
        let remainTime = CDArenaGlobal.getData(E_ArenaGlobal.BattleTime).value * 60 * 1000;
        const remain_num = NodeUtils.getChildByName(root, 'remain_num');
        let update = () => {
            if (remainTime <= 0) {
                // WndBattleResult.open(null, false, E_BattleReportType.Arena);
                this.close();
                ITimer.clear(remain_num, update);
                return;
            }
            remainTime -= 1000;
            let desTime = TimerUtils.getTimeDesc(remainTime, 2);
            remain_num.getComponent(cc.Label).string = desTime;

        }
        ITimer.frameLoop(60, remain_num, update)
    }
}