import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { HashMap } from "../../api/struct/HashMap";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDLordGlobal } from "../../data/excel/CDLordGlobal";
import { CDLordTraining, E_CDLordTraining } from "../../data/excel/CDLordTraining";
import { CDMath, E_CDMath } from "../../data/excel/CDMath";
import { E_LordGlobal } from "../../data/defs/lord/E_LordGlobal";
import { E_TrainPos } from "../../data/defs/train/E_TrainPos";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDTrain } from "../../data/server/SDTrain";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndRuleTips } from "../com/WndRuleTips";
import { WndDescUtils } from "../utils/WndDescUtils";
import { WndIconUtils } from "../utils/WndIconUtils";
import { Spine } from "../../api/nodes/Spine";



/**
 * 训练
 */
export class WndTrain extends PrefabUIWnd {
    /**选中事件 */
    private static readonly SEL_EVENT = 'WndTrain_Sel_Pos_Event';
    /**当前选中的部位 */
    protected posSelected = -1;


    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('trainning/train_main');
        IAsync.on(IAsync.getEventId(E_AsyncEvent.TrainPosLevelUp), this, (pos: number) => {
            if (pos === this.posSelected) {
                this.selectPos(pos);
            }
        });
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node], this);
        const trainItemID = CDLordGlobal.getData(E_LordGlobal.TrainItemID).value;

        //
        {
            const cur = NodeUtils.getChildByName(node, 'const_item_have').getComponent(cc.Label);
            const update = () => {
                cur.string = StringUtils.getBigNumberShow(MyServer.sdPlayer.getItemNum(trainItemID));
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), cur.node, (k: number) => {
                if (k === trainItemID) {
                    update();
                }
            });
        }

        //提示按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndRuleTips.open(LanguageUtils.getV(700004));
            });
        }

        //共鸣按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_all');
            Button.addDefaultListener(btn, () => {
                this.resonate();
            });

            const cur = NodeUtils.getChildByName(btn, 'cur').getComponent(cc.Label);
            const next = NodeUtils.getChildByName(btn, 'next').getComponent(cc.Label);

            const update = () => {
                const train = MyServer.sdPlayer.train;
                const maxl = SDTrain.getMaxResonateLevel(train);
                cur.string = '全身训练+' + train.resonate;
                next.string = '(' + SDTrain.getCurResonateProcess(train) + '/' + maxl + ')'
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.TrainResonateUpdate), btn, update);
            IAsync.on(IAsync.getEventId(E_AsyncEvent.TrainPosLevelUp), btn, update);
        }

        const enoughColor = ApiUtils.rgba(0x412D1B);
        const unenoughColor = ApiUtils.rgba(0xf0423f);

        //升一级
        {
            const times = 1;
            const btn = NodeUtils.getChildByName(node, 'guide_btn_one');
            Button.addDefaultListener(btn, () => {
                this.train(times);
            });

            const label = NodeUtils.getChildByName(node, 'lvup_num_one').getComponent(cc.Label);
            const update = (pos: number) => {
                const needs = this.getNeedItemNum(pos, times);
                let gray = false;
                if (this.isItemEnough(needs)) {
                    label.node.color = enoughColor;
                }
                else {
                    label.node.color = unenoughColor;
                    gray = true;
                }
                if (!gray) {
                    gray = !this.isLevelOK(pos, times);
                }
                if (needs.size() > 0) {
                    label.string = StringUtils.getBigNumberShow(needs.getValues()[0]);
                }
                else {
                    gray = true;
                    label.string = '已满级';
                }
                btn.gray = gray;

            };
            IAsync.on(WndTrain.SEL_EVENT, label.node, update);
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), label.node, (k: number) => {
                if (k === trainItemID) {
                    update(this.posSelected);
                }
            });
        }

        //升10级
        {
            const times = 10;
            const btn = NodeUtils.getChildByName(node, 'btn_ten');
            Button.addDefaultListener(btn, () => {
                this.train(times);
            });

            const label = NodeUtils.getChildByName(node, 'lvup_num_ten').getComponent(cc.Label);
            const update = (pos: number) => {
                const needs = this.getNeedItemNum(pos, times);
                let gray = false;
                if (this.isItemEnough(needs)) {
                    label.node.color = enoughColor;
                }
                else {
                    label.node.color = unenoughColor;
                    gray = true;
                }
                if (!gray) {
                    gray = !this.isLevelOK(pos, times);
                }
                if (needs.size() > 0) {
                    label.string = StringUtils.getBigNumberShow(needs.getValues()[0]);
                }
                else {
                    gray = true;
                    label.string = '已满级';
                }
                btn.gray = gray;
            };
            IAsync.on(WndTrain.SEL_EVENT, label.node, update);
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), label.node, (k: number) => {
                if (k === trainItemID) {
                    update(this.posSelected);
                }
            });
        }



        //等级需求
        {
            const label = NodeUtils.getChildByName(node, 'lv_need_tip').getComponent(cc.Label);
            IAsync.on(WndTrain.SEL_EVENT, label.node, (pos: number, config: CDLordTraining) => {
                const train = MyServer.sdPlayer.train;
                const lv = train.getLevel(pos);
                const tlv = SDTrain.getMaxLevel(lv, 1);
                if (lv === tlv) {
                    label.string = '已满级';
                    label.node.color = enoughColor;
                    return;
                }
                label.string = '角色等级达到' + config.reqLv + '级';
                if (MyServer.sdPlayer.playerInfo.level < config.reqLv) {
                    label.node.color = unenoughColor;
                }
                else {
                    label.node.color = enoughColor;
                }

                //图标切换
                const itemConfig = CDItem.getData(config.costItem);
                const imgUrl = 'com_res/icons/' + itemConfig.icon;
                const icon = NodeUtils.getChildByName(node, 'cost_item_icon');
                const const_item_have = NodeUtils.getChildByName(node, 'const_item_have');
                const icon1 = NodeUtils.getChildByName(node, 'lvup_icon_one');
                const icon10 = NodeUtils.getChildByName(node, 'lvup_icon_ten');
                Loader.loadDynamicSprite(icon, imgUrl);
                Loader.loadDynamicSprite(icon1, imgUrl);
                Loader.loadDynamicSprite(icon10, imgUrl);
                const_item_have.getComponent(cc.Label).string = StringUtils.getBigNumberShow
                    (MyServer.sdPlayer.getItemNum(config.costItem));

            });
        }

        //
        this.initPos(NodeUtils.getChildByName(node, 'poss'));
        this.initUpdateInfo(NodeUtils.getChildByName(node, 'updates'));
    }


    /**
     * 更新信息
     * @param node 
     */
    protected initUpdateInfo(node: cc.Node): void {
        //等级提示
        {
            const curLv = NodeUtils.getChildByName(node, 'current_level').getComponent(cc.Label);
            const nextLv = NodeUtils.getChildByName(node, 'next_level').getComponent(cc.Label);
            const update = () => {
                const lv = MyServer.sdPlayer.train.getLevel(this.posSelected);
                curLv.string = lv + '级';
                nextLv.string = SDTrain.getMaxLevel(lv, 1) + '级';
            };
            IAsync.on(WndTrain.SEL_EVENT, curLv.node, update);
        }

        const invalidType = -1;
        const invaildID = -1;
        const idList = [];
        let curMath: CDMath = null;
        let nextMath: CDMath = null;

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = 0;
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = invalidType;
                typeID[1] = invaildID;
            }
        };

        //重置
        const rebuild = () => {
            const pos = this.posSelected;
            const train = MyServer.sdPlayer.train;
            const lv = train.getLevel(pos);
            const tlv = SDTrain.getMaxLevel(lv, 1);
            const curConfig = CDLordTraining.getData(lv);
            const nextConfig = CDLordTraining.getData(tlv);
            const curMathId = curConfig.getAttr(E_CDLordTraining.math_1 + pos);
            const nextMathId = nextConfig.getAttr(E_CDLordTraining.math_1 + pos);

            idList.length = 0;
            curMath = CDMath.getData(curMathId);
            nextMath = CDMath.getData(nextMathId);

            if (!curMath || !nextMath) {
                if (!curMath) {
                    console.error('can not find math:' + curMathId);
                    SuspendTip.add('配置数据未找到，math id = ' + curMathId);
                }
                if (!nextMath) {
                    console.error('can not find math:' + nextMathId);
                    SuspendTip.add('配置数据未找到，math id = ' + nextMathId);
                }
                return;
            }
            for (let i = E_CDMath.id + 1; i < E_CDMath.EnumCount; i++) {
                const curv = curMath.getAttr(i) as number;
                const maxv = nextMath.getAttr(i) as number;
                if (curv !== 0 || maxv !== 0) {
                    idList.push(i);
                }
            }
        };
        rebuild();

        //更新单个
        const updateCell = (type: number, id: number, cell: cc.Node) => {
            let curv = 0;
            let nextv = 0;
            if (curMath) {
                curv = curMath.getAttr(id) as number;
            }
            if (nextMath) {
                nextv = nextMath.getAttr(id) as number;
            }

            const icon = NodeUtils.getChildByName(cell, 'icon');
            Loader.loadDynamicSprite(icon, WndIconUtils.getMathIconUrl(id));

            const title = NodeUtils.getChildByName(cell, 'title').getComponent(cc.Label);
            title.string = WndDescUtils.getAttrDesc(id);

            const cv = NodeUtils.getChildByName(cell, 'value').getComponent(cc.Label);
            cv.string = StringUtils.getBigNumberShow(curv);

            const nv = NodeUtils.getChildByName(cell, 'nextv').getComponent(cc.Label);
            nv.string = StringUtils.getBigNumberShow(nextv);

            const uv = NodeUtils.getChildByName(cell, 'updatev').getComponent(cc.Label);
            uv.string = StringUtils.getBigNumberShow(nextv - curv);

            const flag = NodeUtils.getChildByName(cell, 'flag');
            flag.active = nextv !== curv;
            flag.scaleY = nextv >= curv ? 1 : -1;
        };

        const scrollRoot = NodeUtils.getChildByName(node, 'scroll_view_root');
        const prefab = NodeUtils.getChildByName(node, 'update_item');
        const ctrl = ScrollViewUtils.createCells(scrollRoot, prefab, getCellTypeID, updateCell, true, { rowColSize: 1, cellDx: 10, cellDy: 10 });
        ctrl.resetCapacity(idList.length);

        IAsync.on(WndTrain.SEL_EVENT, this, () => {
            rebuild();
            ctrl.resetCapacity(idList.length);
            ctrl.updateAll();
        });

        //默认选中头部
        this.selectPos(E_TrainPos.Head);
    }


    /**
     * 初始化位置
     * @param node 
     */
    protected initPos(node: cc.Node): void {
        const cs = node.children;
        const lv = cs[E_TrainPos.EnumCount];
        const lvs: cc.Node[] = [];
        const spineArr: Spine[] = [];


        const update = (pos: number) => {
            const lvNode = lvs[pos];
            const spineNode = spineArr[pos];
            lvNode.getComponent(cc.Label).string = 'Lv.' + MyServer.sdPlayer.train.getLevel(pos);
            if (spineNode) {
                spineNode.play('xunlianshengji', false, 1, true);
            }

        };

        IAsync.on(IAsync.getEventId(E_AsyncEvent.TrainPosLevelUp), this, update);

        for (let i = 0; i < E_TrainPos.EnumCount; i++) {
            const posNode = cs[i];
            RedSpot.addRedPoint(posNode, [E_RedEvent.RedPoint_Train_Update], RED_TYPE.common, false, i);
            Spine.createAsync('xunlianshengji/xunlianshengji', (sp: Spine) => {
                if (!sp) {
                    return;
                }
                sp.zIndex = 1;
                sp.name = 'sp';
                posNode.addChild(sp);
                spineArr[i] = sp;
            }, posNode);
            Button.addDefaultListener(posNode, () => {
                this.selectPos(i);
            });
            const mylv = lvs[i] = NodeUtils.instantiate(lv);
            mylv.x = posNode.x;
            mylv.y = posNode.y - posNode.height / 2;
            node.addChild(mylv);

            update(i);
        }

        lv.active = false;

        //选中标志
        {
            const selFlag = NodeUtils.getChildByName(node.parent, 'sel_flag');
            IAsync.on(WndTrain.SEL_EVENT, selFlag, () => {
                const posNode = cs[this.posSelected];
                selFlag.x = posNode.x;
                selFlag.y = posNode.y;
            });
        }
    }


    /**
     * 等级是否满足要求
     * @param pos 
     * @param times 
     */
    protected isLevelOK(pos: number, times: number): boolean {
        const train = MyServer.sdPlayer.train;
        const lv = train.getLevel(pos);
        const tlv = SDTrain.getMaxLevel(lv, times);
        if (lv === tlv) {
            return true;
        }
        const config = CDLordTraining.getData(tlv - 1);
        if (config) {
            return config.reqLv <= MyServer.sdPlayer.playerInfo.level;
        }
        return true;
    }


    /**
     * 道具是否充足
     * @param need 
     * @returns 
     */
    protected isItemEnough(need: HashMap<number, number>): boolean {
        const player = MyServer.sdPlayer;
        const ks = need.getKeys();
        const vs = need.getValues();
        for (let i = 0, len = ks.length; i < len; i++) {
            const have = player.getItemNum(ks[i]);
            if (vs[i] > have) {
                return false;
            }
        }
        return true;
    }


    /**
     * 获取需要的数量
     * @param pos 
     * @param times 
     */
    protected getNeedItemNum(pos: number, times: number): HashMap<number, number> {
        const train = MyServer.sdPlayer.train;
        const lv = train.getLevel(pos);
        const tlv = SDTrain.getMaxLevel(lv, times);
        const ns = SDTrain.getLevelupNeedItem(lv, tlv);
        return ns;
    }


    /**
     * 选中部位
     * @param pos 
     */
    protected selectPos(pos: number): void {
        this.posSelected = pos;
        const posLv = MyServer.sdPlayer.train.getLevel(pos);
        const config = CDLordTraining.getData(posLv);
        IAsync.dispatch(WndTrain.SEL_EVENT, pos, config);
    }


    /**
     * 训练
     * @param times 
     */
    protected train(times: number): void {
        const lv = MyServer.sdPlayer.train.getLevel(this.posSelected);
        const tlv = SDTrain.getMaxLevel(lv, times);
        if (lv === tlv) {
            SuspendTip.add('已达到最高等级');
            return;
        }

        const map = this.getNeedItemNum(this.posSelected, times);
        const k = map.getKeys()[0];
        const v = map.getValues()[0];
        const have = MyServer.sdPlayer.getItemNum(k);
        if (v > have) {
            const config = CDItem.getData(k);
            SuspendTip.add(LanguageUtils.getV(config.name) + '不足');
            return;
        }

        //发送请求
        IAsync.on(Proto.reqTrain(this.posSelected, times), this, (code: number, pos: number, oldv: number, newv: number) => {
            if (code === 0) {
                SuspendTip.add('恭喜成功升到' + newv + '级');
                // WndTrainTip.open(pos, oldv, newv);
            }
            else if (code === 1) {
                SuspendTip.add('已达到最高等级');
            }
            return true;
        });
    }


    /**点击共鸣 */
    protected resonate(): void {
        IAsync.on(Proto.reqResonate(), this, (code: number, oldv: number, newv: number) => {
            if (code === 0) {
                if (oldv === newv) {
                    if (oldv >= SDTrain.getResonateMax()) {
                        SuspendTip.add('已达到最高等级');
                    }
                    else {
                        SuspendTip.add('先升级所有部位等级后才可升级共鸣');
                    }
                }
                else {
                    SuspendTip.add('共鸣升到' + newv + '级');
                    // WndTrainTip.open(oldv, newv);
                }
            }
            else if (code === 1) {
                SuspendTip.add('已达到最高等级');
            }
            return true;
        });
    }
}
