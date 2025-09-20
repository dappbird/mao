import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewCellCtrl, TSV_UpdateCell } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { CDMission } from "../../data/excel/CDMission";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { E_MissionType } from "../../data/defs/mission/E_MissionType";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { ComViewTabBtns } from "../com/layers/ComViewTabBtns";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { MissionCellOutUtils } from "./MissionCellOutUtils";
import { MissionUtils } from "./MissionUtils";


/**
 * 任务-成就
 */
export class WndMissionAchievement extends PrefabUIWnd {
    /**标签切换事件 */
    protected tabBtnEventName = '';
    /**页面 */
    protected scrollViews: cc.Node[] = [];


    public init(): void {
        this.loadUIPrefab('mission/achievement');
    }

    protected initPrefabUI(node: cc.Node): void {
        //标题
        {
            const bg = NodeUtils.getChildByName(node, 'title_bg');
            const title = bg.children[0].getComponent(cc.Label);
            const time = bg.children[1].getComponent(cc.Label);
            title.string = LanguageUtils.getV(607);
            time.node.active = false;
        }

        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        //提示按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                SuspendTip.add('功能暂未开放，敬请期待');
            });
        }

        //标签页
        const tabGroups = [E_MissionGroup.Cultivate, E_MissionGroup.Battle, E_MissionGroup.Res];
        let tab_btns = NodeUtils.getChildByName(node, 'view_tab_btns');
        this.tabBtnEventName = ComViewTabBtns.init(
            tab_btns,
            ['养成', '战斗', '资源'],
            [608, 609, 610]
        );
        //加入红点
        let tab_btnsChild = tab_btns.children;
        let event = [E_RedEvent.RedPoint_Achievement_YANGCHENG_Update,
        E_RedEvent.RedPoint_Achievement_BATTLE_Update, E_RedEvent.RedPoint_Achievement_ZIYUAN_Update];
        for (let i = 0; i < tab_btnsChild.length; ++i) {
            RedSpot.addRedPoint(tab_btnsChild[i], [event[i]], RED_TYPE.common);
        }

        IAsync.on(this.tabBtnEventName, this, (idx: number) => {
            this.createView(idx);
            for (let i = 0; i < tabGroups.length; i++) {
                if (this.scrollViews[i]) {
                    this.scrollViews[i].active = idx === i;
                }
            }
        });

        //默认选中第一个
        ITimer.callLater(this, () => {
            IAsync.dispatch(this.tabBtnEventName, 0);
        });
    }


    /**
     * 创建指定页面
     * @param index 
     */
    private createView(index: number): void {
        if (this.scrollViews[index]) {
            return;
        }

        const viewBg = NodeUtils.getChildByName(this.prefabUINode, 'view_bg');
        const update = (list: CDMission[]) => {
            const missionType = E_MissionType.Achievement;
            const missionGroup = E_MissionGroup.Cultivate + index;
            const selType = 1;
            MissionUtils.doingUpdateGroupList2(list, missionType, missionGroup, selType);
        };

        const viewOut = this.scrollViews[index] = MissionCellOutUtils.init(
            viewBg,
            (view: cc.Node, ctrl: ScrollViewCellCtrl, updateCell: TSV_UpdateCell, list: CDMission[]) => {
                MissionUtils.updateGroupList(view, ctrl, updateCell, list, update);
            },
            null,
            this
        );
        viewOut.zIndex = 1 + index;
    }
}