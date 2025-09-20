

import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { E_Date } from "../../api/timer/E_Date";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_Camp } from "../../data/defs/server_fight/E_Camp";
import { ArenaRecord } from "../../data/struct/ArenaRecord";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndBattleReplay } from "../battle/record/WndBattleRecord";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndArenaTool } from "./WndArenaTool";

/**玩家胜利或失败枚举 */
const enum playerState {
    win,
    lose,
}

/**
 * 竞技场战斗数据
 */
export class WndBattleDataView extends PrefabUIWnd {

    public constructor() {
        super();
        this.fullScreen = true;
    }

    /**初始化 */
    public init(): void {
        this.fullScreen = true;
        this.loadUIPrefab('arena/battleDataView')
    }



    protected initPrefabUI(node: cc.Node) {
        this.initDefaultView(node);
    }

    /**初始化默认数据 */
    private initDefaultView(node) {
        {
            this.initPlayerList();
        }

        /**关闭 */
        {
            let btn_back = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn_back, () => {
                this.close();
            })
        }
    }

    /**信息列表 */
    private async initPlayerList() {
        const scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        const viewItem = NodeUtils.getChildByName(this.prefabUINode, 'outter_view_item');

        viewItem.active = false;

        /**请求记录 */
        WndArenaTool.recordData((recordData: ArenaRecord[]) => {

            if (!recordData || recordData.length <= 0) {
                return;
            }

            /**战斗记录 */
            let arenaRecordData = recordData;
            arenaRecordData.sort((a, b) => {
                return b.time - a.time;
            })
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < arenaRecordData.length) {
                    typeID[0] = 1;
                    typeID[1] = idx;
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, index: number, cell: cc.Node) => {

                let data: ArenaRecord = arenaRecordData[index];
                let winRoot = NodeUtils.getChildByName(cell, 'win_root');
                let fail_root = NodeUtils.getChildByName(cell, 'fail_root');
                let recordTime = NodeUtils.getChildByName(cell, 'timeBg').children[0];
                recordTime.getComponent(cc.Label).string = TimerUtils.getTimeDateZoneDsc(E_Date.Year, E_Date.Minute, data.time);
                this.updateInfo(winRoot, data, playerState.win);
                this.updateInfo(fail_root, data, playerState.lose);

                Button.addDefaultListener(cell, () => {
                    WndBattleReplay.open(data.battleId);
                });
                cell.getComponent(cc.Button).zoomScale = 1.03;
            };

            const ctrl = ScrollViewUtils.createCells(scrollRoot, viewItem, getCellTypeID, updateCell, true,
                { rowColSize: 1, cellDx: 5, cellDy: 20, paddingLeftRatio: 1 });
            ctrl.resetCapacity(arenaRecordData.length);
        });
    }

    /**更新信息
     * 
     * @param infoNode 玩家信息节点
     * @param data 数据
     */
    private updateInfo(infoNode: cc.Node, data: ArenaRecord, state: playerState) {
        let winCamp = data.winCamp;
        let winPlayer = winCamp === E_Camp.Left ? data.leftPlayer : data.rightPlayer;
        let losePlayer = winCamp === E_Camp.Left ? data.rightPlayer : data.leftPlayer;
        /**玩家数据 */
        let playerData = state === playerState.win ? winPlayer : losePlayer;
        /**基础信息 */
        let base = playerData.player;
        /**玩家信息(头像昵称啥的) */
        let info = base.snapshot.playerInfo;

        let nickName = NodeUtils.getChildByName(infoNode, 'nameBg').children[0].getComponent(cc.Label);
        let headIcon = NodeUtils.getChildByName(infoNode, 'head_icon');
        Loader.loadDynamicSprite(headIcon, WndIconUtils.getPlayerHeadIconUrl(info.headIcon));
        nickName.string = "" + info.nickname;
        /**排名 */
        {
            let rankRoot = NodeUtils.getChildByName(infoNode, 'rank_root');
            /**排名值 */
            rankRoot.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1611) + (base.rankIndex < 0 ? '无' : (base.rankIndex + playerData.rankIndexUpdate + 1).toString());
            /**是否是上升排名 */
            let isUp = playerData.rankIndexUpdate < 0 ? true : false;
            let color = isUp ? cc.Color.GREEN : cc.Color.RED
            /**箭头根路径*/
            let pathRoot = 'images/mianban/';
            /**箭头类型图片名 */
            let arrowPath = isUp ? 'zhuangbei_shangsheng' : 'zhuangbei_xiajiang';
            /**是否显示箭头跟变化值 */
            let isShowChange = playerData.rankIndexUpdate !== 0 && base.rankIndex >= 0;
            /**箭头 */
            let arrowNode = rankRoot.children[1];
            arrowNode.active = isShowChange;
            Loader.loadDynamicSprite(arrowNode, pathRoot + arrowPath);
            /**上升或下降值*/
            let arrowNumLb = arrowNode.children[0];
            arrowNumLb.active = isShowChange;
            let upNum = playerData.rankIndexUpdate > 0 ? ('-' + playerData.rankIndexUpdate) : ('+' + Math.abs(playerData.rankIndexUpdate));
            arrowNumLb.getComponent(cc.Label).string = '' + upNum;
            arrowNumLb.color = color;
        }
        /**积分 */
        {
            let jifenRoot = NodeUtils.getChildByName(infoNode, 'jifen_root');
            /**积分值 */
            let totalJifen = playerData.arenaScoreUpdate + base.arenaScore;
            jifenRoot.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1515) + totalJifen;
            /**是否是上升积分 */
            let isUp = playerData.arenaScoreUpdate >= 0 ? true : false;
            let color = isUp ? cc.Color.GREEN : cc.Color.RED
            /**箭头根路径*/
            let pathRoot = 'images/mianban/';
            /**箭头类型图片名 */
            let arrowPath = isUp ? 'zhuangbei_shangsheng' : 'zhuangbei_xiajiang';
            /**是否显示箭头跟变化值 */
            let isShowChange = playerData.arenaScoreUpdate !== 0;
            /**箭头 */
            let arrowNode = jifenRoot.children[1];
            arrowNode.active = isShowChange;
            Loader.loadDynamicSprite(arrowNode, pathRoot + arrowPath);
            /**上升或下降值*/
            let arrowNumLb = arrowNode.children[0];
            arrowNumLb.active = isShowChange;
            arrowNumLb.getComponent(cc.Label).string = '' + (playerData.arenaScoreUpdate > 0
                ? '+' + playerData.arenaScoreUpdate : playerData.arenaScoreUpdate);
            arrowNumLb.color = color;
        }
    }

}