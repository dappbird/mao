import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { CDStage } from "../../data/excel/CDStage";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { CEUnitLv } from "../../data/excel_extend/CEUnitLv";
import { MyServer } from "../../data/MyServer";
import { SDHandUp } from "../../data/server/SDHangUp";
import { DropContent } from "../../data/struct/DropContent";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndGetReward } from "../com/WndGetReward";
import { WndIconUtils } from "../utils/WndIconUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDUnitLv } from "../../data/excel/CDUnitLv";
import { CDStageGlobal } from "../../data/excel/CDStageGlobal";

/**更新奖励列表 */
const HANDUPREWARD_UPDATE_LIST = 'HANDUPREWARD_UPDATE_LIST';

/**
 * 挂机奖励
 */
export class WndhandUpReward extends PrefabUIWnd {
    public init(): void {
        this.loadUIPrefab('handUpReward/handUpReward');
        IAsync.on(Proto.reqUpdateHangUpReward(), this, (code: number) => {
            return true;
        })
    }

    protected initPrefabUI(node: cc.Node): void {
        /**标题 */
        {
            NodeUtils.getChildByName(node, 'title_lb').getComponent(cc.Label).string = LanguageUtils.getV(1001);
        }

        /**按钮 */
        {
            let btn_close = NodeUtils.getChildByName(node, 'btn_close');
            btn_close.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1006);
            Button.addDefaultListener(btn_close, () => {
                this.close();
            })
            let btn_rec = NodeUtils.getChildByName(node, 'btn_rec');
            btn_rec.children[0].getComponent(cc.Label).string = LanguageUtils.getV(603);
            Button.addDefaultListener(btn_rec, () => {
                IAsync.on(Proto.reqGetHangUpReward(), this, (code: number, info: string) => {
                    if (0 === code) {
                        WndGetReward.open(info);
                        this.close();
                        //IAsync.dispatch(E_UPDATE_LIST);
                    }
                })

            })

        }
        /**产出 */
        {
            let topLayout = NodeUtils.getChildByName(node, 'top');
            let topIcon = NodeUtils.getChildByName(node, 'topIcon');
            let curStage = MyServer.sdPlayer.battleStage.battleStageId;
            let stageDt = CDStage.getData(curStage);
            let iconList = [CDStageGlobal.getData(7).value,
            CDStageGlobal.getData(8).value, CDStageGlobal.getData(9).value];
            let numIdx = ['outputExp', 'outputGold', 'outputStone'];
            for (let i = 0; i < iconList.length; ++i) {
                let iconPath = WndIconUtils.getItemIconUrl(iconList[i]);
                let icon = NodeUtils.instantiate(topIcon);
                Loader.loadDynamicSprite(icon.getChildByName('icon'), iconPath);
                let num: number = stageDt[numIdx[i]];
                icon.getChildByName('num').getComponent(cc.Label).string = num + '/m';
                icon.parent = topLayout;
                icon.active = true;
            }
        }

        /**挂机时间 */
        {
            let handupNum = NodeUtils.getChildByName(node, 'handupNum').getComponent(cc.Label);
            NodeUtils.getChildByName(node, 'handupStr').getComponent(cc.Label).string = LanguageUtils.getV(1001);
            let update = () => {
                let handTime = SDHandUp.getHangUpTime(MyServer.sdPlayer);
                let min = Math.floor(handTime / 1000 / 60);
                let hour = Math.floor(handTime / 1000 / (60 * 60));
                if (min <= 60) {
                    min = min <= 0 ? 0 : min;
                    handupNum.string = LanguageUtils.getV(1002).replace('%', min.toString());
                } else if (hour >= 1 && hour < 12) {
                    handupNum.string = LanguageUtils.getV(1003).replace('%', hour.toString());
                } else if (hour >= 12) {
                    handupNum.string = LanguageUtils.getV(1007);
                    ITimer.clearAll(handupNum);
                }
            }
            ITimer.frameLoop(10, handupNum, update)
        }
        /**挂机经验 */
        {
            let levelUpNeed = NodeUtils.getChildByName(node, 'levelUpNeed');
            let levelUpNeedNum = NodeUtils.getChildByName(node, 'levelUpNeedNum');
            levelUpNeed.getComponent(cc.Label).string = LanguageUtils.getV(1004);

            let lv = MyServer.sdPlayer.playerInfo.level;
            let exp = MyServer.sdPlayer.getItemNum(E_ItemID.Exp);
            exp -= CEUnitLv.lvExpCount[lv - 1];
            let unitLv = CDUnitLv.getData(lv);
            if (!unitLv) {
                levelUpNeedNum.getComponent(cc.Label).string = '玩家等级达到最大';
            } else {
                let maxExp = unitLv.exp;
                let remainExp = maxExp - exp;
                let curStage = MyServer.sdPlayer.battleStage.battleStageId;
                let stageDt = CDStage.getData(curStage);
                let outExp = stageDt.outputExp;
                //升级需要的分钟
                let needMin = Math.ceil(remainExp / outExp);
                let needHour = Math.ceil(needMin / 60);
                let num = needMin >= 60 ? needHour : needMin;
                let idx = needMin >= 60 ? 1003 : 1002;
                levelUpNeedNum.getComponent(cc.Label).string = LanguageUtils.getV(idx).replace('%', num.toString());
            }

        }
        this.initRewardList()
    }

    /**奖励列表 */
    private initRewardList() {
        const idList: number[] = [];
        let typeList: number[] = [];
        let numList: number[] = [];
        let equipLevel: number[] = [];
        let itemPrefab = NodeUtils.getChildByName(this.prefabUINode, 'wupinkuang_01')
        let scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root')
        //生成列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = typeList[idx];
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, indx: number, cell: cc.Node, idx: number) => {
            let num = numList[idx];
            let level = equipLevel[idx];
            let id = idList[idx]
            ComItemNodeUtils.updateInfo(type, id, cell, 'default', 0, false, true, num);
            let lv = NodeUtils.getChildByName(cell, 'lv1');
            lv.active = level > 0;
            if (level > 0) {
                lv.getComponent(cc.Label).string = 'Lv.' + level;
            }
        };
        const innerViewConfig: ScrollViewConfiguration = { rowColSize: 4, cellDx: 3, paddingTop: 0 };
        const ctrl = ScrollViewUtils.createCells(scrollRoot, itemPrefab, getCellTypeID, updateCell, true, innerViewConfig);
        let dropContent = MyServer.sdPlayer.battleStage.hangUpReward;
        this.getRewardList(dropContent, idList, typeList, numList, equipLevel);
        ctrl.resetCapacity(idList.length);
        /**更新挂机显示奖励 */
        let updateCountDown = () => {
            let down = SDHandUp.getHangUpRewardCountDown(MyServer.sdPlayer);
            if (down <= 0) {
                IAsync.on(Proto.reqUpdateHangUpReward(), this, (code: number) => {
                    if (0 === code) {
                        IAsync.dispatch(HANDUPREWARD_UPDATE_LIST);
                    }
                    return true;
                })
            }
        }

        /**更新奖励列表 */
        IAsync.on(HANDUPREWARD_UPDATE_LIST, this, () => {
            let data = MyServer.sdPlayer.battleStage.hangUpReward;
            idList.length = 0;
            typeList.length = 0;
            numList.length = 0;
            this.getRewardList(data, idList, typeList, numList, equipLevel);
            ctrl.resetCapacity(idList.length);
            ctrl.updateAll();
        })
        updateCountDown();
        ITimer.frameLoop(70, this, updateCountDown)
    }

    /**奖励列表赋值
     * 
     * @param drop 奖励
     * @param idList id
     * @param typeList 类型
     * @param numList 数量
     */
    private getRewardList(drop: DropContent, idList: number[], typeList: number[], numList: number[], equipLevel: number[]) {
        if (drop.getItemKeys().length > 0) {
            const ks = drop.getItemKeys();
            const vs = drop.getItemValues();
            for (let i = 0, len = ks.length; i < len; i++) {
                const config = CDItem.getData(ks[i]);
                if (config) {
                    idList.push(config.id);
                    typeList.push(config.itemType);
                    numList.push(vs[i]);
                    equipLevel.push(0);
                }
            }
        }
        /**武器数量叠加数据 */
        {
            if (drop.getEquipValues().length > 0) {
                let equipList = drop.getEquipValues();
                for (let i = 0; i < equipList.length; ++i) {
                    let equip = equipList[i];
                    let config = CDItem.getData(equip.configId);
                    if (config) {
                        idList.push(config.id);
                        numList.push(1);
                        typeList.push(config.itemType);
                        let level = equip.level > 0 ? equip.level : 0;
                        equipLevel.push(level);
                    }
                }
            }
        }

    }
}