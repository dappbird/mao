import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewCellCtrl, TSV_UpdateCell } from "../../api/nodes/utils/ScrollViewUtils";
import { CDMission } from "../../data/excel/CDMission";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { E_MissionType } from "../../data/defs/mission/E_MissionType";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { MissionCellOutUtils } from "../mission/MissionCellOutUtils";
import { MissionUtils } from "../mission/MissionUtils";




/**
 * 任务-在线奖励
 */
export class WndOnLineReward extends PrefabUIWnd {
    /**标签切换事件 */
    protected tabBtnEventName = '';
    /**页面 */
    protected scrollViews: cc.Node[] = [];


    public init(): void {
        this.loadUIPrefab('onLineReward/onLineReward');
    }

    protected initPrefabUI(node: cc.Node): void {
        //标题
        {
            const title = NodeUtils.getChildByName(node, 'title_lab');
            title.getComponent(cc.Label).string = LanguageUtils.getV(1101);
        }

        // //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'close');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        this.createView();

    }


    /**
     * 创建页面
     */
    private createView(): void {
        const viewBg = NodeUtils.getChildByName(this.prefabUINode, 'view_bg');
        const update = (list: CDMission[]) => {
            const missionType = E_MissionType.Daily;
            const missionGroup = E_MissionGroup.OnLine;
            const selType = 0;
            MissionUtils.doingUpdateGroupList2(list, missionType, missionGroup, selType);
        };

        MissionCellOutUtils.init(viewBg, (view: cc.Node, ctrl: ScrollViewCellCtrl, updateCell: TSV_UpdateCell, list: CDMission[]) => {
            MissionUtils.updateGroupList(view, ctrl, updateCell, list, update);
        }, null, this);
    }
}