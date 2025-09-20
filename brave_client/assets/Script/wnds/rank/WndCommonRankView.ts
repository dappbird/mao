import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { MyServer } from "../../data/MyServer";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndServiceReward } from "../arena/WndServiceReward";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { ComViewTabBtns } from "../com/layers/ComViewTabBtns";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndIconUtils } from "../utils/WndIconUtils";
import { COMMON_RANK_BTN_TYPE } from "./WndRank";
import { WndChatPlayerInfo } from "../chat/WndChatPlayerInfo";
import RankTool from "./RankTool";
/**更新数据 */
const DATA_UPDATE_EVENT_NAME = 'DATA_UPDATE_EVENT_NAME';
/**
 *通用排行榜界面
 */
export class WndCommonRankView extends PrefabUIWnd {
    /**奖励界面初始化完毕 */
    protected rewardInited = false;
    /**排行榜类型 */
    private showType: COMMON_RANK_BTN_TYPE;
    /**存储所有排行数据 */
    private rankList: any[] = [];
    /**储存所有自己排名索引数据 */
    private selfRankList: number[] = [];
    private pageViewList: cc.Node[] = [];
    /**标签事件 */
    private tabBtnEventName: string;
    /**翻页控制器 */
    private ctrl: PageViewCtrl;

    /**获取数据中 */
    private isLoadding: boolean = false;

    public constructor() {
        super();
        this.fullScreen = true;
    }

    public init(showType: COMMON_RANK_BTN_TYPE): void {

        this.showType = showType;
        this.loadUIPrefab('rank/rankView');

    }

    /**前三名和自己 */
    private setTopThree(node: cc.Node) {
        //前三名
        {
            const bg = NodeUtils.getChildByName(node, 'rank_top_3');
            const update = () => {
                const chs = bg.children;
                for (let i = 0; i < chs.length; i++) {
                    const boss = chs[i];
                    const data = this.rankList[this.showType][i];
                    const icon = NodeUtils.getChildByName(boss, 'player_icon');
                    const word_name = NodeUtils.getChildByName(boss, 'word_name').getComponent(cc.Label);
                    const score = NodeUtils.getChildByName(boss, 'fight_score').getComponent(cc.Label);
                    NodeUtils.getChildByName(boss, 'icon').active = (this.showType == COMMON_RANK_BTN_TYPE.zhanli);
                    let bgRoot = RankTool.getTopThreeBgResRoot(this.showType, 0);
                    let bgIdx = i + 1;
                    if (this.showType == COMMON_RANK_BTN_TYPE.shijieboss) {
                        bgIdx = 1;
                    } else if (this.showType == COMMON_RANK_BTN_TYPE.shilianta) {
                        if (i == 2) {
                            bgIdx = 2;
                        }
                    } else if (this.showType == COMMON_RANK_BTN_TYPE.zhuxian) {
                        bgIdx = 1;
                    }
                    Loader.loadDynamicSprite(boss, bgRoot + bgIdx);
                    if (data) {
                        icon.active = true;
                        let playerInfo = this.getPlayerInfo(data);
                        Loader.loadDynamicSprite(icon, WndIconUtils.getPlayerHeadIconUrl(playerInfo.headIcon));
                        word_name.string = playerInfo.nickname;
                        score.string = RankTool.getScoreByType(this.showType, data);
                        Button.addDefaultListener(boss, () => {
                            let snapshot = data.player || data.snapshot;
                            WndChatPlayerInfo.open(snapshot);
                        })
                    }
                    else {
                        icon.active = false;
                        word_name.string = '';
                        score.string = '0';
                    }
                }
            };
            update();
            IAsync.on(DATA_UPDATE_EVENT_NAME, bg, update);
        }
        //自己
        {
            const node = NodeUtils.getChildByName(this.prefabUINode, 'rank_view');
            const selfBg = NodeUtils.getChildByName(node, 'self_rank_index');
            const word_index = NodeUtils.getChildByName(selfBg, 'word_index').getComponent(cc.Label);
            const word_name = NodeUtils.getChildByName(selfBg, 'word_name').getComponent(cc.Label);
            const word_score = NodeUtils.getChildByName(selfBg, 'word_score').getComponent(cc.Label);
            const score_icon = NodeUtils.getChildByName(selfBg, 'score_icon')
            let isShowIcon = (this.showType == COMMON_RANK_BTN_TYPE.zhanli)
            score_icon.active = isShowIcon;
            const update = () => {
                let rankNum = this.selfRankList[this.showType];
                word_index.string = (rankNum >= 0 && rankNum != null) ? ('第' + (rankNum + 1) + '名') : '未上榜';
                word_name.string = MyServer.sdPlayer.playerInfo.nickname;
                word_score.string = RankTool.getSelfScoreByType(this.showType);
                isShowIcon = (this.showType == COMMON_RANK_BTN_TYPE.zhanli)
                score_icon.active = isShowIcon;
            };
            update();
            IAsync.on(DATA_UPDATE_EVENT_NAME, selfBg, update);
        }
    }

    /**获取排行数据 */
    private getRankDt(showType: COMMON_RANK_BTN_TYPE, cb?: Function) {
        this.isLoadding = true;

        if (this.rankList[showType]) {
            this.isLoadding = false;
            if (cb) {
                cb();
            }
            return;
        }
        /**克隆数据 */
        let cloneDt = (data1) => {
            let data = [];
            for (let i = 0; i < data1.length; ++i) {
                data.push(data1[i])
            }
            this.rankList[showType] = data;

        }
        let dealData = (data, selfIndex: number) => {
            cloneDt(data);
            this.selfRankList[showType] = selfIndex;
            if (cb) {
                cb();
            }
            this.isLoadding = false;
        }
        switch (showType) {
            case COMMON_RANK_BTN_TYPE.shijieboss: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.shijieboss, 99, dealData);
                break;
            }
            case COMMON_RANK_BTN_TYPE.shilianta: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.shilianta, 99, dealData);
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhanli: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.zhanli, 99, dealData);
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhuxian: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.zhuxian, 99, dealData);
                break;
            }
            case COMMON_RANK_BTN_TYPE.jingji: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.jingji, 99, dealData);
                break;
            }

        }
    }

    /**获取玩家数据  解决竞技场的玩家数据结构跟其他排行不一致 */
    protected getPlayerInfo(data: any): any {
        let playerInfo = data.snapshot ? data.snapshot.playerInfo : data.player.playerInfo;
        return playerInfo;
    }

    protected initPrefabUI(node: cc.Node): void {
        const biaoti = NodeUtils.getChildByName(node, 'pet_biaoti');
        const title = NodeUtils.getChildByName(biaoti, 'title_lab');
        const bg_up = NodeUtils.getChildByName(node, 'bg_up');

        let rankDataLb = NodeUtils.getChildByName(this.prefabUINode, 'rankDataLb');
        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }
        CommonTop2Layer.init(node);
        /**本服奖励按钮 */
        let setArenaBtnState = () => {
            let arenaReward = this.prefabUINode.getChildByName('arenaReward');
            arenaReward.active = this.showType === COMMON_RANK_BTN_TYPE.jingji;
            Button.addDefaultListener(arenaReward, () => {
                WndServiceReward.open()
            })
        }
        RankTool.setViewComByType(this.showType, rankDataLb);
        setArenaBtnState();
        this.getRankDt(this.showType, () => {
            this.setTopThree(node);
            //页面切换按钮
            {
                let view_tab_btns = NodeUtils.getChildByName(this.prefabUINode, 'view_tab_btns');
                const names = [];
                const LanguageIdx: number[] = [1501, 1503, 1504, 1502, 1505];
                for (let i = 0; i < COMMON_RANK_BTN_TYPE.count; ++i) {
                    let str = LanguageUtils.getV(LanguageIdx[i]);
                    names[i] = str;
                }
                this.tabBtnEventName = ComViewTabBtns.init(view_tab_btns, names,);
                /**当前选择类型 */
                let curSelectType: number = null;
                let updatePages = (type: number) => {
                    for (let i = 0; i < this.pageViewList.length; ++i) {
                        if (this.pageViewList[i]) {
                            this.pageViewList[i].active = (i === type)
                        }
                    }
                }
                /**设置界面 */
                let setView = (type: number) => {
                    if (curSelectType == type) {
                        return;
                    }
                    curSelectType = type;
                    let biaotiNum = RankTool.getTopThreeBgResRoot(curSelectType, 1);
                    let bg = RankTool.getTopThreeBgResRoot(curSelectType, 2);
                    Loader.loadDynamicSprite(biaoti, biaotiNum);
                    Loader.loadDynamicSprite(bg_up, bg);
                    title.getComponent(cc.Label).string = names[curSelectType];
                    this.showType = type;
                    RankTool.setViewComByType(this.showType, rankDataLb);
                    setArenaBtnState();
                    this.getRankDt(this.showType, () => {
                        this.initRank(this.showType);
                        updatePages(type);
                        IAsync.dispatch(DATA_UPDATE_EVENT_NAME);
                    });
                }
                //监听点击切换
                IAsync.on(this.tabBtnEventName, this, setView);
                //默认选中第一个
                ITimer.callLater(this, () => {
                    IAsync.dispatch(this.tabBtnEventName, this.showType);
                });
            }
            this.initRank(this.showType);
        });
    }

    /**
     * 排行榜
     */
    protected initRank(showType: number): void {
        if (this.pageViewList[showType]) {
            return
        }
        const node = NodeUtils.getChildByName(this.prefabUINode, 'rank_view');
        let page_view_root = NodeUtils.getChildByName(node, 'page_view_root');
        let dataList = [];
        let fullData = (data) => {
            dataList.length = 0;
            for (let i = 0; i < this.rankList[showType].length; ++i) {
                if (i > 2) {
                    data.push(this.rankList[showType][i]);
                }
            }
        }
        fullData(dataList);
        //翻页列表
        {
            const prefab = NodeUtils.getChildByName(node, 'rank_item');
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < dataList.length) {
                    typeID[0] = 0;
                    typeID[1] = dataList[idx];
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };
            const updateCell = (type: number, data: any, cell: cc.Node, index: number) => {
                if (!data || !cc.isValid(cell)) {
                    return;
                }
                /**当前排行数据 */
                const curRankdata = data;
                const word_index = NodeUtils.getChildByName(cell, 'index_word').getComponent(cc.Label);
                const word_name = NodeUtils.getChildByName(cell, 'name_word').getComponent(cc.Label);
                const score_icon = NodeUtils.getChildByName(cell, 'score_icon')
                let isShowIcon = (this.showType == COMMON_RANK_BTN_TYPE.zhanli);
                score_icon.active = isShowIcon;
                const word_score = NodeUtils.getChildByName(cell, 'score_word').getComponent(cc.Label);
                word_index.string = '' + (index + 4);
                let playerInfo = this.getPlayerInfo(curRankdata);
                word_name.string = playerInfo.nickname;
                //只定位一次
                const widget = word_score.node.getComponent(cc.Widget);
                if (widget && widget.enabled) {
                    word_score.string = '0';
                    NodeUtils.updateAlignment(word_score.node);
                    widget.enabled = false;
                }
                word_score.string = StringUtils.getBigNumberShow(RankTool.getScoreByType(this.showType, curRankdata));
            };
            let root = NodeUtils.instantiate(page_view_root);
            root.parent = node
            this.pageViewList[showType] = root;
            //每页数量
            this.ctrl = PageViewUtils.createCells(
                root,
                prefab,
                getCellTypeID,
                updateCell,
                {
                    pageColCount: 1,
                    cellDy: 10,
                    paddingLeftRatio: 1,
                }
            );

            let pagesNum = NodeUtils.getChildByName(root, 'page_index');
            //自动更新翻页属性
            let pv = root.getComponentInChildren(cc.PageView);
            ITimer.frameLoop(1, pv, () => {
                const idx = pv.getCurrentPageIndex() + 1;
                pagesNum.getComponent(cc.Label).string = idx + '/' + (pv.getPages().length <= 0 ? 1 : pv.getPages().length);
            });
            this.ctrl.resetCapacity(dataList.length);
            let page_ctrl = NodeUtils.getChildByName(root, 'page_ctrl');
            let left = NodeUtils.getChildByName(page_ctrl, 'left_arrow');
            let right = NodeUtils.getChildByName(page_ctrl, 'right_arrow');
            PageViewUtils.setCtrl(root, left, right);
        }
    }
}