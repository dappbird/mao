import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Wnd } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { Tween } from "../../api/tween/Tween";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_BattleAttr } from "../../data/defs/server_fight/E_BattleAttr";
import { E_StageGlobal } from "../../data/defs/stage/E_StageGlobal";
import { CDStageGlobal } from "../../data/excel/CDStageGlobal";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { BattleLogicNode } from "../battle/BattleLogicNode";
import { E_ClientBattleDataAttr } from "../battle/data/ClientBattleData";
import { BattleWorldBoss } from "../battle/types/BattleWorldBoss";
import { WndConfirmDialog } from "../com/WndConfirmDialog";


/**世界boss战斗界面 */
export class WndWorldBossBattle extends Wnd {


    protected constructor() {
        super();
        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);
    }


    public init(): void {

        //战斗界面
        const battleNode = new BattleWorldBoss(() => {
            this.fullScreen = true;
            WndMgr.update(false);
        });
        battleNode.zIndex = 1;
        this.addChild(battleNode);

        //boss挑战信息界面
        Loader.loadRes('prefabs/boss/boss_main_page', cc.Prefab, (err: any, res: cc.Prefab) => {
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
    private initUI(node: cc.Node, logic: BattleLogicNode): void {

        const chs = node.children;

        //放弃按钮
        {
            const btn = chs[chs.length - 1];
            Button.addDefaultListener(btn, () => {
                WndConfirmDialog.open(LanguageUtils.getV(533), LanguageUtils.getV(534), (r: number) => {
                    if (1 === r && !this.destroyed) {
                        this.close();
                    }
                });
            });
        }

        for (let i = 0, len = chs.length - 1; i < len; i++) {
            const word = chs[i].children[0].children[1].getComponent(cc.Label);
            switch (i) {
                case 0://剩余时间
                    {
                        const duraction = CDStageGlobal.getData(E_StageGlobal.WorldBossChallengeDuraction).value;
                        const update = () => {
                            if (logic.curBattle) {
                                const pt = logic.curBattle.attrs[E_ClientBattleDataAttr.PlayTime];
                                const time = duraction - pt;
                                word.string = TimerUtils.getTimeDesc(time, 2);
                            }
                            else {
                                word.string = TimerUtils.getTimeDesc(duraction, 2);
                            }
                        };
                        update();
                        ITimer.frameLoop(1, word.node, update);
                    }
                    break;

                case 1://本次战斗伤害
                    {
                        const update = (v: number) => {
                            if (!logic.curBattle) {
                                return;
                            }
                            v = v || logic.curBattle.attrs[E_ClientBattleDataAttr.EnemyHurtCount];
                            word.string = StringUtils.getBigNumberShow(v);
                        };
                        update(0);
                        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleAttrsUpdate), word.node, (id: number, v: number) => {
                            if (id === E_BattleAttr.MonsterHurtCount) {
                                update(v);
                            }
                        });
                        ITimer.frameLoop(1, word.node, update);
                    }
                    break;

                case 2: //历史最高伤害
                    word.string = StringUtils.getBigNumberShow(MyServer.sdPlayer.worldBoss.maxScore);
                    break;

                case 3: //今日战斗次数
                    word.string = MyServer.sdPlayer.worldBoss.fightTimes + '次';
                    break;

            }
        }
    }
}