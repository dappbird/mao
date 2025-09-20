import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewInOut } from "../../api/nodes/utils/ScrollViewInOut";
import { ScrollViewCellCtrl, ScrollViewConfiguration, ScrollViewUtils, TSV_UpdateCell } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDMission } from "../../data/server/SDMission";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { RewardScrollViewShow } from "../com/layers/RewardScrollViewShow";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { MissionBtn } from "./MissionBtn";

/**回调类型 */
export type T_UpdateMissionList = (view: cc.Node, ctrl: ScrollViewCellCtrl, updateCell: TSV_UpdateCell, list: CDMission[]) => void;


/**
 * 任务列表工具
 */
export abstract class MissionCellOutUtils {

    /**进度缓冲 */
    private static progress: number[] = [];


    /**
     * 初始化
     * @param viewBg 
     * @param updateMissionList 
     * @param viewConfig 
     * @param targetWnd 目标窗体
     * @returns 
     */
    public static init(
        viewBg: cc.Node,
        updateMissionList: T_UpdateMissionList,
        viewConfig?: ScrollViewConfiguration,
        targetWnd?: PrefabUIWnd,
    ): cc.Node {

        const pageBg = NodeUtils.getChildByName(viewBg, 'page_bg');
        const viewOutPrefab = NodeUtils.getChildByName(viewBg, 'scroll_view_root');
        const viewOutItem = NodeUtils.getChildByName(viewBg, 'outter_view_item');
        const viewInItem = NodeUtils.getChildByName(viewBg, 'inner_view_item');

        viewOutPrefab.active = false;
        viewOutItem.active = false;
        viewInItem.active = false;

        const viewOut = NodeUtils.instantiate(viewOutPrefab);
        viewOut.x = 0;
        viewOut.y = 0;
        pageBg.addChild(viewOut);

        //外层数据
        const outterScrollView = viewOut.getComponentInChildren(cc.ScrollView);
        const missionList: CDMission[] = [];

        if (!viewConfig) {
            viewConfig = { rowColSize: 1, cellDx: 20, paddingTopRatio: 0, autoInMiddle: false };
        }

        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < missionList.length) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, index: number, cell: cc.Node) => {
            const config = missionList[index];
            this.update(config, viewConfig, outterScrollView, cell, viewInItem, targetWnd);
        };

        const ctrl = ScrollViewUtils.createCells(viewOut, viewOutItem, getCellTypeID, updateCell, true,
            { rowColSize: 1, cellDx: 5, cellDy: 20, paddingLeftRatio: 1 });

        updateMissionList(viewOut, ctrl, updateCell, missionList);

        return viewOut;
    }


    /**
     * 更新
     * @param config 
     * @param viewConfig 
     * @param outterScrollView 
     * @param outScrollViewCell 
     * @param viewInItem 
     */
    public static update(
        config: CDMission,
        viewConfig: ScrollViewConfiguration,
        outterScrollView: cc.ScrollView,
        outScrollViewCell: cc.Node,
        viewInItem: cc.Node,
        parent: PrefabUIWnd
    ): void {

        MissionBtn.initCom(outScrollViewCell, config, parent);

        //标题和进度 + 按钮
        {
            const titleBg = NodeUtils.getChildByName(outScrollViewCell, 'title_bg');
            const name = NodeUtils.getChildByName(titleBg, 'name').getComponent(cc.Label);
            const curv = NodeUtils.getChildByName(titleBg, 'curv').getComponent(cc.Label);
            const maxv = NodeUtils.getChildByName(titleBg, 'maxv').getComponent(cc.Label);
            const middle_flag = NodeUtils.getChildByName(titleBg, 'middle_flag');
            const completeNode = NodeUtils.getChildByName(titleBg, 'complete');
            //在线奖励特殊处理
            if (config.group == E_MissionGroup.OnLine) {
                let lbArr = ['prev_flag', 'next_flag', 'curv', 'middle_flag', 'maxv']
                for (let i = lbArr.length - 1; i >= 0; i--) {
                    NodeUtils.getChildByName(titleBg, lbArr[i]).active = false;
                }
                const rewarded = SDMission.isRewardGetted(MyServer.sdPlayer, config.id);
                const zaixain_zhezhao = NodeUtils.getChildByName(outScrollViewCell, 'zaixain_zhezhao');
                zaixain_zhezhao.active = rewarded;


            }

            //为了闪烁没那么明显
            {
                const chs = titleBg.children;
                for (let i = chs.length - 1; i >= 0; i--) {
                    chs[i].anchorX = 0;
                }
            }

            name.string = LanguageUtils.getV(config.name);

            let firstTime = true;
            let lastComplete = false;
            let lastRewarded = false;
            let lastProgress = [0, 0];

            const update = () => {
                if (!outScrollViewCell.activeInHierarchy) {
                    return;
                }

                const nowTime = ITimer.getServerTime();
                const player = MyServer.sdPlayer;
                const rewarded = SDMission.isRewardGetted(player, config.id);
                const complete = SDMission.isMissionComplete(player, config.id, nowTime);
                const progress: number[] = this.progress;
                SDMission.getMissionProgress(player, config, nowTime, progress);

                if (lastProgress[0] !== progress[0] || firstTime) {
                    curv.string = progress[0] + '';
                    lastProgress[0] = progress[0];
                }
                if (lastProgress[1] !== progress[1] || firstTime) {
                    maxv.string = progress[1] + '';
                    lastProgress[1] = progress[1];
                }

                if (!firstTime
                    && lastComplete === complete
                    && lastRewarded === rewarded) {
                    return;
                }

                firstTime = false;
                lastComplete = complete;
                lastRewarded = rewarded;
                completeNode.active = rewarded && config.group !== E_MissionGroup.OnLine;
                if (rewarded) {
                    curv.node.active = false;
                    maxv.node.active = false;
                    middle_flag.active = false;
                }
                else {
                    if (config.group !== E_MissionGroup.OnLine) {
                        curv.node.active = true;
                        maxv.node.active = true;
                        middle_flag.active = true;
                    }


                    if (rewarded) {
                        curv.node.color = cc.Color.BLACK;
                    }
                    else if (complete) {
                        curv.node.color = cc.Color.GREEN;
                    }
                    else {
                        curv.node.color = cc.Color.RED;
                    }
                }
            };
            update();
            ITimer.clearAll(outScrollViewCell);
            ITimer.frameLoop(10, outScrollViewCell, update);
        }

        //物品
        RewardScrollViewShow.init(config.reward, outScrollViewCell, viewInItem, this.getCellInComItem, viewConfig);

        //设置内外
        const innerScrollView = outScrollViewCell.getComponentInChildren(cc.ScrollView);
        ScrollViewInOut.setOuterScrollView(innerScrollView, outterScrollView);
    }


    /**
    * 通用物品框
    * @param cell 
    */
    private static getCellInComItem(cell: cc.Node): cc.Node {
        return cell.children[0];
    }
}