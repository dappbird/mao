import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewCellCtrl, ScrollViewUtils, TSV_UpdateCell } from "../../api/nodes/utils/ScrollViewUtils";
import { TouchEventCtrl } from "../../api/nodes/utils/TouchEventCtrl";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { E_MissionType } from "../../data/defs/mission/E_MissionType";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { SDMission } from "../../data/server/SDMission";
import { Mission } from "../../data/struct/Mission";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { ComViewTabBtns } from "../com/layers/ComViewTabBtns";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { MissionBtn } from "./MissionBtn";
import { MissionCellOutUtils } from "./MissionCellOutUtils";
import { MissionUtils } from "./MissionUtils";


/**
 * 任务-每日
 */
export class WndMissionDaily extends PrefabUIWnd {
    /**选中可领取奖励事件 */
    private static readonly SEL_REWARD_EVENT_NAME = 'WndMission_SEL_REWARD_EVENT_NAME';
    /**标签页 */
    private static readonly groupIndexList = [E_MissionGroup.Daily];

    /**标签切换事件 */
    protected tabBtnEventName = '';
    /**页面 */
    protected scrollViews: cc.Node[] = [];

    /**活跃度列表 */
    protected dailyActivityList: CDMission[];
    /**积分数组 */
    protected missionValueList: number[] = [];


    public init(): void {
        //this.fullScreen = true;
        NodeUtils.addDefaultWidget(this);
        this.loadUIPrefab('mission/daily');
    }

    protected initPrefabUI(node: cc.Node): void {

        //通用上层
        // CommonTop2Layer.init(node);

        //标题
        {
            const bg = NodeUtils.getChildByName(node, 'title_bg');
            const title = bg.children[0].getComponent(cc.Label);
            const time = bg.children[1].getComponent(cc.Label);
            title.string = LanguageUtils.getV(600);
            time.string = LanguageUtils.getV(601);

            // const updateTime = () => {

            // };
            // updateTime();
            // ITimer.frameLoop(15, time.node, updateTime);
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
                //TODO
                SuspendTip.add('功能暂未开放，敬请期待');
            });
        }

        //任务说明
        {
            const bg = NodeUtils.getChildByName(node, 'renwu_huodudi');
            const word = NodeUtils.getChildByName(bg, 'word').getComponent(cc.Label);
            const txt = word.string;

            const view = NodeUtils.getChildByName(bg, 'scroll_view_root');
            const viewItem = NodeUtils.getChildByName(bg, 'wupinkuang_01');
            let drop: SDDrop = null;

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
                ComItemNodeUtils.updateClientDrop(cell, drop, idx);
            };

            const ctrl = ScrollViewUtils.createCells(view, viewItem, getCellTypeID, updateCell, false,
                { rowColSize: 1, cellDx: 20, cellDy: 20, paddingLeftRatio: 1, autoInMiddle: true });

            let lastConfig: CDMission = null;
            const updateReward = (idx: number) => {
                const config = this.dailyActivityList[idx];
                if (config === lastConfig) {
                    return;
                }
                lastConfig = config;

                if (drop) {
                    drop.destroy();
                }
                if (config) {
                    drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config.reward);
                    ctrl.resetCapacity(Math.min(3, drop.getDropCount()));
                    ctrl.updateAll();
                    word.string = txt.replace('s%', this.missionValueList[idx] + '');
                }
                else {
                    ctrl.resetCapacity(0);
                    ctrl.updateAll();
                    word.string = '';
                }
            };
            IAsync.on(WndMissionDaily.SEL_REWARD_EVENT_NAME, bg, updateReward);
        }

        //进度条
        {
            const progressBg = NodeUtils.getChildByName(node, 'progress_bg');
            progressBg.gray = !this.initDailyActive(progressBg);
        }

        //标签页
        {
            this.tabBtnEventName = ComViewTabBtns.init(
                NodeUtils.getChildByName(node, 'view_tab_btns'),
                ['每日'],
                [606]
            );

            IAsync.on(this.tabBtnEventName, this, (idx: number) => {
                this.createView(idx);
                for (let i = WndMissionDaily.groupIndexList.length - 1; i >= 0; i--) {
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
    }


    /**初始化日常活跃 */
    private initDailyActive(node: cc.Node): boolean {
        const itemList: cc.Node[] = [];
        const missionValueList: number[] = this.missionValueList;
        let activityList: CDMission[] = null;
        let updateBar: Function = null;

        //平分坐标
        {
            const itemPrefab = NodeUtils.getChildByName(node, 'item_prefab');
            const parent = NodeUtils.getChildByName(node, 'list');
            itemPrefab.active = false;

            const update = (force: boolean) => {
                //触摸中不更新
                if (!force && TouchEventCtrl.inTouching) {
                    return;
                }

                //更新判定
                {
                    const oldActivityList = activityList;
                    activityList = this.dailyActivityList = SDMission.getDailyActivityMissionList(MyServer.sdPlayer, ITimer.getServerTime());
                    let same = oldActivityList !== null && oldActivityList.length === activityList.length;
                    if (same) {
                        for (let i = 0, len = activityList.length; i < len; i++) {
                            if (activityList[i] !== oldActivityList[i]) {
                                same = false;
                                break;
                            }
                        }
                    }
                    if (same) {
                        return;
                    }
                }

                //释放旧的
                parent.destroyAllChildren();
                itemList.length = 0;
                missionValueList.length = 0;

                const dx = activityList.length <= 1 ? (parent.width / 2) : (parent.width / (activityList.length));

                //第0个用积分图标填充
                {
                    const item = NodeUtils.instantiate(itemPrefab);
                    item.x = - parent.width / 2;
                    item.zIndex = 1;
                    parent.addChild(item);

                    const icon = NodeUtils.getChildByName(item, 'icon');
                    Loader.loadDynamicSprite(icon, 'images/renwu/renwu_jifen');
                    Button.addDefaultListener(icon, () => {

                    });

                    //需要的值
                    {
                        let update = () => {
                            const word = NodeUtils.getChildByName(item, 'activity_count').getComponent(cc.Label);
                            const num = MyServer.sdPlayer.getItemNum(E_ItemID.DailyActivity);
                            word.string = StringUtils.getBigNumberShow(num);
                        }
                        IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), icon, (id: number) => {
                            if (id === E_ItemID.DailyActivity) {
                                update();
                            }
                        });
                        update();
                    }
                }

                let lastSelIndex = -1;
                activityList.sort((a, b) => {
                    return a.id - b.id;
                })
                //创建新的
                for (let i = 0, len = activityList.length; i < len; i++) {
                    const config = activityList[i];
                    const item = itemList[i] = NodeUtils.instantiate(itemPrefab);
                    item.x = (i + 1) * dx - parent.width / 2;
                    item.zIndex = i + 1;
                    parent.addChild(item);

                    //当前选中
                    {
                        const selFlag = NodeUtils.getChildByName(item, 'b');
                        const update = (idx: number) => {
                            selFlag.active = idx === i;
                        };
                        IAsync.on(WndMissionDaily.SEL_REWARD_EVENT_NAME, selFlag, update);
                    }

                    //需要的值
                    {
                        missionValueList[i] = config.taskValue_1_2;
                        const word = NodeUtils.getChildByName(item, 'activity_count').getComponent(cc.Label);
                        word.string = StringUtils.getBigNumberShow(missionValueList[i]);
                    }

                    //按钮状态->更新图标
                    {
                        const icon = NodeUtils.getChildByName(item, 'icon');
                        const redSp = NodeUtils.getChildByName(icon, 'red');
                        Button.addDefaultListener(icon, () => {
                            if (lastSelIndex !== i) {
                                lastSelIndex = i;
                                IAsync.dispatch(WndMissionDaily.SEL_REWARD_EVENT_NAME, i);
                                let isGetted = SDMission.isRewardGetted(MyServer.sdPlayer, config.id)
                                let iscomp = SDMission.isMissionComplete(MyServer.sdPlayer, config.id, ITimer.getServerTime());
                                if (iscomp && !isGetted) {
                                    this.getActivityReward(config.id);
                                }
                            }
                            else {
                                this.getActivityReward(config.id);
                            }
                        });

                        const update = () => {
                            const status = MyServer.sdPlayer.mission.getStatus(config.id);
                            const isGet = status && status.isGetReward === true;
                            const isCanGet = MyServer.sdPlayer.getItemNum(E_ItemID.DailyActivity) >= missionValueList[i];
                            let url = isGet ? 'c' : (isCanGet ? 'b' : 'a');
                            let isGeted = SDMission.isRewardGetted(MyServer.sdPlayer, config.id);
                            redSp.active = isCanGet && !isGeted;
                            Loader.loadDynamicSprite(icon, 'images/renwu/renwu_libao_' + url);
                        }
                        update();
                        IAsync.on(Mission.TOTAL_EVENT_ID, icon, update);
                        IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), icon, (id: number) => {
                            if (id === E_ItemID.DailyActivity) {
                                update();
                            }
                        });
                    }
                }

                if (updateBar) {
                    updateBar();
                }
            };

            update(true);
            //ITimer.frameLoop(30, parent, update);
        }

        //进度值
        {
            const bar = NodeUtils.getChildByName(node, 'progress_bar');
            updateBar = () => {
                if (missionValueList.length === 0) {
                    bar.width = bar.parent.width;
                    return;
                }

                const player = MyServer.sdPlayer;
                const num = player.getItemNum(E_ItemID.DailyActivity);

                for (let i = missionValueList.length - 1; i >= 0; i--) {
                    const icon = NodeUtils.getChildByName(itemList[i], 'icon');
                    icon.gray = num < missionValueList[i];
                    if (!icon.gray) {
                        icon.gray = SDMission.isRewardGetted(player, activityList[i].id);
                    }
                }

                for (let i = missionValueList.length - 1; i >= 0; i--) {
                    if (num >= missionValueList[i]) {
                        let r = 1;
                        if (i < missionValueList.length - 1) {
                            const rt = i + (num - missionValueList[i]) / (missionValueList[i + 1] - missionValueList[i]);
                            r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        }
                        bar.width = bar.parent.width * r;
                        break;
                    }
                    if (i == 0 && num < missionValueList[i]) {
                        let r = 1;
                        const rt = i + (num - missionValueList[i]) / missionValueList[i];
                        r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        bar.width = bar.parent.width * r;
                    }
                }
            };
            updateBar();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), bar, (id: number) => {
                if (id === E_ItemID.DailyActivity) {
                    updateBar();
                }
            });
        }

        //选第一个可领未领的
        {
            const player = MyServer.sdPlayer;
            const nowTime = ITimer.getServerTime();
            let selIdx = -1;

            //可领取
            for (let i = 0, len = activityList.length; i < len; i++) {
                const config = activityList[i];
                if (!SDMission.isRewardGetted(player, config.id)
                    && SDMission.isMissionComplete(player, config.id, nowTime)) {
                    selIdx = i;
                    break;
                }
            }

            //不可领取的未领取
            if (selIdx < 0) {
                selIdx = activityList.length - 1;
                for (let i = 0, len = activityList.length; i < len; i++) {
                    const config = activityList[i];
                    if (!SDMission.isRewardGetted(player, config.id)) {
                        selIdx = i;
                        break;
                    }
                }
            }

            IAsync.dispatch(WndMissionDaily.SEL_REWARD_EVENT_NAME, selIdx);
        }

        return true;
    }


    /**
     * 领取活跃度奖励
     * @param missionID 
     */
    protected getActivityReward(missionID: number): void {
        MissionBtn.getReward(this, missionID);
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
            const missionType = E_MissionType.Daily;
            const missionGroup = WndMissionDaily.groupIndexList[index];
            const selType = 0;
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