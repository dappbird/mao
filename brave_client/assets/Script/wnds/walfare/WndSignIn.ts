import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { MyServer } from "../../data/MyServer";
import { SDWelfareSign } from "../../data/server/SDWelfareSign";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";

/**
 * 福利-签到
 */
export class WndSignIn extends PrefabUIWnd {


    public init(): void {
        this.loadUIPrefab('welfare/signin');
    }

    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node.children[0], node.children[1]], this);

        const itemPrefab = NodeUtils.getChildByName(node, 'reward_item');
        const parent = itemPrefab.parent;
        itemPrefab.active = false;

        const itemList: cc.Node[] = [];

        for (let i = 0; i < 6; i++) {
            const item = itemList[i] = NodeUtils.instantiate(itemPrefab);
            const clickNode = NodeUtils.getChildByName(item, 'clickNode');
            item.active = true;
            item.zIndex = i + 1;
            parent.addChild(item);

            const r = Math.floor(i / 3);
            const c = i % 3;
            item.x = c === 0 ? itemPrefab.x : (c === 1 ? 0 : -itemPrefab.x);
            item.y = r === 0 ? itemPrefab.y : (-150);
            const selGet = MyServer.sdPlayer.welfare.signIn.signDay % 7;
            let target = i === selGet ? clickNode : item;
            const now = TimerUtils.getDayZeroTime(ITimer.getServerTime());
            const sign = MyServer.sdPlayer.welfare.signIn;
            const cur = (now === sign.lastSignTime) ? ((sign.signDay - 1) % 7) : (sign.signDay % 7);
            if (i === cur && (i === selGet)) {
                Spine.createAsync('qiandaoguang/qiandaoguang', (sp: Spine) => {
                    if (!sp) {
                        return;
                    }
                    sp.zIndex = 1;
                    sp.name = 'sp';
                    item.addChild(sp);
                    sp.y -= 25;
                    sp.play('qiandaoguang', true);

                }, item);
            }
            clickNode.active = i === selGet ? true : false;
            Button.addDefaultListener(target, () => {

                if (i === selGet) {
                    let sp = NodeUtils.getChildByName(item, 'sp');
                    if (sp) {
                        sp.destroy();
                    }
                    this.signIn();
                }
                else if (i > selGet) {
                    SuspendTip.add('不能提前签到哦');
                }
                else {
                    SuspendTip.add('不能重复签到哦');
                }
            });

            //第n天
            {
                const days = NodeUtils.getChildByName(item, 'days_lab').getComponent(cc.Label);
                days.string = LanguageUtils.getV(631 + i);
            }

            //奖励图标
            {
                const icon = NodeUtils.getChildByName(item, 'wupinkuang_01');
                const drop = SDWelfareSign.getClientDrop(MyServer.sdPlayer, i);
                ComItemNodeUtils.updateClientDrop(icon, drop, 0);
                drop.destroy();
            }
        }

        //更新显示
        {
            const update = () => {
                const sign = MyServer.sdPlayer.welfare.signIn;
                const now = TimerUtils.getDayZeroTime(ITimer.getServerTime());
                const cur = (now === sign.lastSignTime) ? ((sign.signDay - 1) % 7) : (sign.signDay % 7);

                for (let i = 0; i < 6; i++) {
                    const item = itemList[i];
                    const tip = NodeUtils.getChildByName(item, 'can_get_tip');
                    const getted = NodeUtils.getChildByName(item, 'reward_getted');
                    tip.active = i === cur + 1;
                    getted.active = i < cur || (i === cur && now === sign.lastSignTime);
                    let sp = NodeUtils.getChildByName(item, 'sp');
                    if (sp && getted.active) {
                        sp.destroy();
                    }


                    //当前可领取
                    const isNow = i === cur;
                    const bg = NodeUtils.getChildByName(item, 'item_bg');
                    const ibg1 = NodeUtils.getChildByName(bg, 'item_bg_1');
                    const ibg2 = NodeUtils.getChildByName(bg, 'item_bg_2');
                    const bg1 = NodeUtils.getChildByName(bg, 'bg_1');
                    const bg2 = NodeUtils.getChildByName(bg, 'bg_2');
                    ibg1.active = bg1.active = !isNow;
                    ibg2.active = bg2.active = isNow;
                }
            };
            update();
            ITimer.frameLoop(5, this, update);
        }


        //第七天特殊
        {
            const bg = NodeUtils.getChildByName(node, 'seven_bg');
            let clickNode = NodeUtils.getChildByName(bg, 'clickNode');
            let reward_getted = NodeUtils.getChildByName(bg, 'reward_getted');
            const index = 6;
            let signDay = MyServer.sdPlayer.welfare.signIn.signDay;
            let target = index === signDay % 7 ? clickNode : bg;
            clickNode.active = index === signDay % 7;
            const sign = MyServer.sdPlayer.welfare.signIn;
            let updateState = () => {
                let signDay = MyServer.sdPlayer.welfare.signIn.signDay;
                const daily = TimerUtils.getDayZeroTime(ITimer.getServerTime());
                reward_getted.active = (sign.lastSignTime <= daily) && (signDay > 0) && (signDay % 7 === 0);
            }
            ITimer.frameLoop(30, this, updateState);
            Button.addDefaultListener(target, () => {
                const cur = MyServer.sdPlayer.welfare.signIn.signDay % 7;
                if (index === cur) {
                    this.signIn();
                }
                else if (index > cur) {
                    SuspendTip.add('不能提前签到哦');
                }
            });

            const drop = SDWelfareSign.getClientDrop(MyServer.sdPlayer, index);
            for (let i = 0; i < 2; i++) {
                const icon = NodeUtils.getChildByName(bg, 'reward_' + (i + 1)).children[0];
                ComItemNodeUtils.updateClientDrop(icon, drop, i);
            }
            drop.destroy();
        }
    }



    /**
     * 签到
     */
    private signIn(): void {
        IAsync.on(Proto.reqWelfareSignIn(), this, (code: number, drop: string) => {
            if (1 === code) {
                SuspendTip.add('一天只能签到一次');
            }
            else if (0 === code) {
                WndGetReward.open(drop);
            }
            return true;
        });
    }
}