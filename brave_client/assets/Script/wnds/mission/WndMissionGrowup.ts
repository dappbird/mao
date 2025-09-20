import { IAsync } from "../../api/event/IAsync";
import { SortUtils } from "../../api/math/SortUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewCellCtrl, ScrollViewUtils, TSV_UpdateCell } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { CDMission } from "../../data/excel/CDMission";
import { CDMissionMainLine, E_CDMissionMainLine } from "../../data/excel/CDMissionMainLine";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { SDMission } from "../../data/server/SDMission";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { ComViewTabBtns } from "../com/layers/ComViewTabBtns";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { MissionBtn } from "./MissionBtn";
import { MissionCellOutUtils } from "./MissionCellOutUtils";
import { MissionUtils } from "./MissionUtils";


/**
 * 任务-成长
 */
export class WndMissionGrowup extends PrefabUIWnd {
    /**标签切换事件 */
    protected tabBtnEventName = '';
    /**页面 */
    protected scrollViews: cc.Node[] = [];


    public init(): void {
        this.fullScreen = true;
        NodeUtils.addDefaultWidget(this);
        this.loadUIPrefab('mission/growup');
    }


    protected initPrefabUI(node: cc.Node): void {

        const nowTime = ITimer.getServerTime();

        //获取未领取的主线任务
        let mainConfig: CDMissionMainLine = SDMission.getMainLineMission(MyServer.sdPlayer, nowTime);
        if (!mainConfig) {
            SuspendTip.add('获取主线任务配置信息失败');
            this.close();
            return;
        }

        let config: CDMission = CDMission.getData(mainConfig.missionId);

        //通用上层
        CommonTop2Layer.init(node);

        //标题
        {
            const bg = NodeUtils.getChildByName(node, 'title_bg');
            const title = bg.children[0].getComponent(cc.Label);
            title.string = LanguageUtils.getV(613);
        }

        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        //任务说明
        {
            const bg = NodeUtils.getChildByName(node, 'desc_bg');
            {
                const title = NodeUtils.getChildByName(bg, 'reward_word_title').getComponent(cc.Label);
                title.string = LanguageUtils.getV(614);
            }
            //进度
            {
                const progress = NodeUtils.getChildByName(bg, 'reward_word_progress').getComponent(cc.Label);
                const prev = LanguageUtils.getV(615);
                const pd = [];
                const updateProgress = () => {
                    SDMission.getMissionProgress(MyServer.sdPlayer, config, ITimer.getServerTime(), pd);
                    progress.string = prev + ':' + pd[0] + '/' + pd[1];
                };
                updateProgress();
                ITimer.frameLoop(30, progress.node, updateProgress);
            }
            //任务名
            {
                const missionName = NodeUtils.getChildByName(bg, 'desc_title').getComponent(cc.Label);
                let update = () => {
                    missionName.string = LanguageUtils.getV(config.title);
                }

                ITimer.frameLoop(30, missionName.node, update);
            }
            //任务描述
            {
                const missionDesc = NodeUtils.getChildByName(bg, 'desc_content').getComponent(cc.Label);
                let update = () => {
                    missionDesc.string = MissionUtils.getMisssionDesc(MyServer.sdPlayer, config);
                }
                ITimer.frameLoop(30, missionDesc.node, update);
            }
            //任务奖励
            {
                const reward_bg = NodeUtils.getChildByName(bg, 'reward_bg');
                const view = NodeUtils.getChildByName(reward_bg, 'scroll_view_root');
                const viewItem = NodeUtils.getChildByName(reward_bg, 'item_prefab');
                let drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config.reward);
                const reward_Btn = NodeUtils.getChildByName(bg, 'reward_Btn');
                Button.addDefaultListener(reward_Btn, () => {
                    MissionBtn.getReward(reward_Btn, mainConfig.missionId);
                })
                const getCellTypeID = (idx: number, typeID: number[]) => {
                    if (idx >= 0 && idx < drop.getDropCount()) {
                        typeID[0] = 1;
                        typeID[1] = idx;
                    }
                    else {
                        typeID[0] = -1;
                        typeID[1] = -1;
                    }
                };

                const updateCell = (type: number, idx: number, cell: cc.Node) => {
                    cell.x = 0;
                    cell.y = 0;
                    ComItemNodeUtils.updateClientDrop(cell.children[0], drop, idx);
                };

                const ctrl = ScrollViewUtils.createCells(view, viewItem, getCellTypeID, updateCell, false,
                    { rowColSize: 1, cellDx: 20, cellDy: 20, paddingLeftRatio: 1, autoInMiddle: true });
                ctrl.resetCapacity(drop.getDropCount());
                ctrl.updateAll();
                IAsync.on(IAsync.getEventId(E_AsyncEvent.updateMissionGrowup), this, () => {
                    mainConfig = null;
                    config = null;
                    drop = null;
                    //获取未领取的主线任务
                    mainConfig = SDMission.getMainLineMission(MyServer.sdPlayer, ITimer.getServerTime());
                    if (!mainConfig) {
                        SuspendTip.add('获取主线任务配置信息失败');
                        this.close();
                        return;
                    }
                    config = CDMission.getData(mainConfig.missionId);
                    drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config.reward);
                    ctrl.resetCapacity(drop.getDropCount());
                    ctrl.updateAll();
                })
            }
        }

        //标签页
        {
            this.tabBtnEventName = ComViewTabBtns.init(
                NodeUtils.getChildByName(node, 'view_tab_btns'),
                ['成长之路'],
                [613]
            );

            IAsync.on(this.tabBtnEventName, this, (idx: number) => {
                this.createView(idx);
            });

            //默认选中第一个
            ITimer.callLater(this, () => {
                IAsync.dispatch(this.tabBtnEventName, 0);
            });
        }
    }


    /**
     * 创建指定页面
     * @param index 
     * @param mainConfig 
     * @returns 
     */
    private createView(index: number): void {
        if (this.scrollViews[index]) {
            return;
        }

        let missionList: number[] = [];
        let mainConfig = null;

        const viewBg = NodeUtils.getChildByName(this.prefabUINode, 'view_bg');
        const viewOut = this.scrollViews[index] = MissionCellOutUtils.init(viewBg, (view: cc.Node, ctrl: ScrollViewCellCtrl, updateCell: TSV_UpdateCell, list: CDMission[]) => {
            let updateList = () => {
                mainConfig = null;
                missionList.length = 0;
                mainConfig = SDMission.getMainLineMission(MyServer.sdPlayer, ITimer.getServerTime());
                if (mainConfig){
                    for (let i = E_CDMissionMainLine.missionId_1; i <= E_CDMissionMainLine.missionId_5; i++) {
                        missionList.push(mainConfig.getAttr(i));
                    }
                }
                list.length = 0;
                for (let i = 0, len = missionList.length; i < len; i++) {
                    const config = CDMission.getData(missionList[i]);
                    if (config) {
                        list.push(config);
                    }
                }
                MissionUtils.sortMission(list);
                ctrl.resetCapacity(list.length);
                ctrl.updateAll();
            }
            updateList();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.updateMissionGrowup), this, () => {
                updateList();
            })

        }, null, this);
        viewOut.zIndex = 1 + index;
    }
}