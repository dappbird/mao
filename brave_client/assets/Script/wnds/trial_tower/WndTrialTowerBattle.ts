import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Wnd } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { Tween } from "../../api/tween/Tween";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_StageGlobal } from "../../data/defs/stage/E_StageGlobal";
import { CDStageGlobal } from "../../data/excel/CDStageGlobal";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { BattleLogicNode } from "../battle/BattleLogicNode";
import { BattleTrialTower } from "../battle/types/BattleTrialTower";
import { WndBattleResult } from "../battleResult/WndBattleResult";
import { WndConfirmDialog } from "../com/WndConfirmDialog";


/**试练塔-战斗界面 */
export class WndTrialTowerBattle extends Wnd {


    protected constructor() {
        super();
        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);
    }


    public init(): void {

        //战斗界面
        const battleNode = new BattleTrialTower(() => {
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

    protected initUI(root: cc.Node, battleLogic: BattleLogicNode) {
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
        let remainTime = CDStageGlobal.getData(E_StageGlobal.WorldBossChallengeDuraction).value;
        const remain_num = NodeUtils.getChildByName(root, 'remain_num');
        let update = () => {
            if (remainTime <= 0) {
                WndBattleResult.open(null, false, E_BattleReportType.TrialTower);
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