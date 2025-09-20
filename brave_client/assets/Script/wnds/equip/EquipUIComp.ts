import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { HashMap } from "../../api/struct/HashMap";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_Consts } from "../../consts/Consts";
import { DataUtils } from "../../data/DataUtils";
import { E_GameBaseAttr } from "../../data/defs/com/E_GameBaseAttr";
import { E_EquipPos } from "../../data/defs/equip/E_EquipPos";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { CDEquipment } from "../../data/excel/CDEquipment";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDPlayer } from "../../data/server/SDPlayer";
import { Player } from "../../data/struct/Player";
import { E_PlayerInfo, PlayerInfo } from "../../data/struct/PlayerInfo";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { SuspendTip } from "../com/SuspendTip";
import { WndMissionAchievement } from "../mission/WndMissionAchievement";
import WndPray from "../pray/WndPray";
import { WndPlayerDetail } from "../role/WndPlayerDetail";
import WndTalent from "../talent/WndTalent";
import { WndTrain } from "../train/WndTrain";
import { WndTujian } from "../tujian/WndTujian";
import { LockFunctionUtils, lockType } from "../utils/LockFunctionUtils";
import { WndDescUtils } from "../utils/WndDescUtils";
import { WndEquipDetail } from "./detail/WndEquipDetail";
import { EquipLayer } from "./EquipLayer";


const { ccclass, property } = cc._decorator;

@ccclass
export default class EquipUIComp extends cc.Component {
    /**整理事件 */
    public static readonly SORT_EVENT_ID = 'EquipUIComp——Sort';
    /**战力上升下降显示更新 */
    public static readonly EQUIPUICOMP_UPDATE_SHORT_DETAIL = 'EQUIPUICOMP_UPDATE_SHORT_DETAIL';
    @property(cc.Label)
    nameL: cc.Label = null;
    @property(cc.Label)
    profession: cc.Label = null;
    @property(cc.Label)
    zhanli: cc.Label = null;

    //防御力
    @property(cc.Label)
    def_phy: cc.Label = null;
    @property(cc.Label)
    def_fire: cc.Label = null;
    @property(cc.Label)
    def_ice: cc.Label = null;
    @property(cc.Label)
    def_shand: cc.Label = null;

    //攻击力
    @property(cc.Label)
    attk_phy: cc.Label = null;
    @property(cc.Label)
    attk_fire: cc.Label = null;
    @property(cc.Label)
    attk_ice: cc.Label = null;
    @property(cc.Label)
    attk_shand: cc.Label = null;

    //天赋，训练，专精
    @property(cc.Node)
    talent: cc.Node = null;
    @property(cc.Node)
    train: cc.Node = null;
    @property(cc.Node)
    mastery: cc.Node = null;


    //装备 魔晶 道具
    @property(cc.Node)
    equip: cc.Node = null;
    @property(cc.Node)
    gem: cc.Node = null;
    @property(cc.Node)
    item: cc.Node = null;

    //分解  整理 仓库
    @property(cc.Node)
    decompose: cc.Node = null;
    @property(cc.Node)
    sortout: cc.Node = null;
    @property(cc.Node)
    store: cc.Node = null;

    //
    @property(cc.Node)
    role: cc.Node = null;

    //八个部位
    @property(cc.Node)
    helmet: cc.Node = null;
    @property(cc.Node)
    necklace: cc.Node = null;
    @property(cc.Node)
    ring: cc.Node = null;
    @property(cc.Node)
    glove: cc.Node = null;
    @property(cc.Node)
    clothes: cc.Node = null;
    @property(cc.Node)
    weapon: cc.Node = null;
    @property(cc.Node)
    shield: cc.Node = null;
    @property(cc.Node)
    shoes: cc.Node = null;

    @property(cc.Node)
    btnAchievement = null;

    @property(cc.Node)
    btnTujian = null;

    @property(cc.Node)
    detailRoot: cc.Node = null;

    //按钮列表
    btnList: cc.Node[];
    /**记录点击的按钮索引 */
    lastClickBtnIdx: number = 0;
    /**属性容器 */
    private attrMap = new HashMap<E_GameBaseAttr, number>();
    /**魔法属性备份 */
    private bkmamaAttr: number = null;
    /**战力备份 */
    private bkZhanliAttr: number = null;

    /**已穿戴节点 */
    protected wearedNodeList: cc.Node[] = [];


    //
    protected start(): void {

        //昵称
        {
            const label = this.nameL;
            const update = () => {
                const name = MyServer.sdPlayer.playerInfo.nickname;
                if (name !== label.string) {
                    label.string = name;
                }
            };
            update();
            IAsync.on(PlayerInfo.EVENT_ID, label.node, (k: number) => {
                if (k === E_PlayerInfo.NICKNAME) {
                    update();
                }
            });
        }

        //职业
        {
            const label = this.profession;
            const update = () => {
                const name = DataUtils.getProfessionName(MyServer.sdPlayer.playerInfo.profession);
                if (name !== label.string) {
                    label.string = name;
                }
            };
            update();
            IAsync.on(PlayerInfo.EVENT_ID, label.node, (k: number) => {
                if (k === E_PlayerInfo.PROFESSION) {
                    update();
                }
            });
        }

        //战力
        {
            const label = this.zhanli;
            const update = () => {
                const name = SDPlayer.getFightScore(MyServer.sdPlayer) + '';
                if (name !== label.string) {
                    label.string = name;
                }
            };
            update();
            IAsync.on(Player.TOTAL_EVENT_ID, label.node, (k: number) => {
                update();
            });
        }



        ///////天赋系统
        let sdp = MyServer.sdPlayer;
        let talentlockID = E_FunctionUnLockId.talent;
        LockFunctionUtils.listenUnLockState(sdp, this.talent, talentlockID, lockType.gray);
        RedSpot.addRedPoint(this.talent, [E_RedEvent.RedPoint_Talent_Update], RED_TYPE.common);
        this.talent.name = 'guide_talentBtn';
        Button.addDefaultListener(this.talent, () => {
            let cb = () => {
                WndTalent.open();
            }
            LockFunctionUtils.isShowLockTips(talentlockID, cb);
        });
        let trainlockID = E_FunctionUnLockId.tran;
        LockFunctionUtils.listenUnLockState(sdp, this.train, trainlockID, lockType.gray);
        RedSpot.addRedPoint(this.train, [E_RedEvent.RedPoint_Train_Update], RED_TYPE.common);
        this.train.name = 'guide_tranBtn';
        Button.addDefaultListener(this.train, () => {
            let cb = () => {
                WndTrain.open();
            }
            LockFunctionUtils.isShowLockTips(trainlockID, cb);
        });
        let masterylockID = E_FunctionUnLockId.gray;
        LockFunctionUtils.listenUnLockState(sdp, this.mastery, masterylockID, lockType.gray);
        RedSpot.addRedPoint(this.mastery, [E_RedEvent.RedPoint_Pray_Update], RED_TYPE.common);
        this.mastery.name = 'guide_masteryBtn';
        Button.addDefaultListener(this.mastery, () => {

            let cb = () => {
                WndPray.open();
            }
            LockFunctionUtils.isShowLockTips(masterylockID, cb);
        });
        let achievementlockID = E_FunctionUnLockId.achievement;
        LockFunctionUtils.listenUnLockState(sdp, this.btnAchievement, achievementlockID, lockType.gray);
        let event = [E_RedEvent.RedPoint_Achievement_Update];
        RedSpot.addRedPoint(this.btnAchievement, event, RED_TYPE.common);
        Button.addDefaultListener(this.btnAchievement, () => {
            let cb = () => {
                WndMissionAchievement.open();
            }
            LockFunctionUtils.isShowLockTips(achievementlockID, cb);
        })
        let tujianlockID = E_FunctionUnLockId.handBook;
        RedSpot.addRedPoint(this.btnTujian, [E_RedEvent.RedPoint_Tujian_Update], RED_TYPE.common);
        LockFunctionUtils.listenUnLockState(sdp, this.btnTujian, tujianlockID, lockType.gray);
        Button.addDefaultListener(this.btnTujian, () => {
            let cb = () => {
                WndTujian.open();
            }
            LockFunctionUtils.isShowLockTips(tujianlockID, cb);
        })

        //切页面
        this.btnList = [this.equip, this.gem, this.item];
        Button.addDefaultListener(this.equip, () => {
            let idx = 0;
            EquipLayer.instance.openPage(idx);
            this.changeBtnFrames(idx);
        });

        Button.addDefaultListener(this.gem, () => {
            let idx = 1;
            EquipLayer.instance.openPage(idx);
            this.changeBtnFrames(idx);
        });

        Button.addDefaultListener(this.item, () => {
            let idx = 2;
            EquipLayer.instance.openPage(idx);
            this.changeBtnFrames(idx);
        });

        //三按钮
        Button.addDefaultListener(this.decompose, () => {

        });

        Button.addDefaultListener(this.sortout, () => {
            IAsync.dispatch(EquipUIComp.SORT_EVENT_ID, true);
        });

        Button.addDefaultListener(this.store, () => {
            SuspendTip.add('即将开放，敬请期待');
        });

        //提示按钮
        {
            const btn = NodeUtils.getChildByName(this.node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndPlayerDetail.open();
            }, cc.Button.Transition.COLOR);
        }

        //八个部位的装备
        this.initWear();
        //属性
        this.initAttr();
        let updateAttr = () => {
            this.initAttr();
        }
        IAsync.on(EquipUIComp.EQUIPUICOMP_UPDATE_SHORT_DETAIL, this, updateAttr);
    }


    /**属性对比面板*/
    private showAttrCompView(out: number[]) {
        let item = NodeUtils.getChildByName(this.node, 'attritem');
        for (let i = 0; i < this.detailRoot.children.length; ++i) {
            ITimer.clearAll(this.detailRoot.children[i])
            this.detailRoot.children[i].destroy();
        }
        this.detailRoot.active = false;
        /**最终展示数据 */
        let showData: any[] = [];
        /**减少的属性列表 */
        let lowData: any[] = [];
        /**显示 */
        let isShowView: boolean = false;

        /**处理需要显示的数据 */
        let pushData = (cur: number, bk: number, desIdx: number) => {
            /**值有变化才需要显示 */
            if (cur !== bk) {
                let data = [];
                isShowView = true;
                /**上升或下降值 */
                let compNum: number = cur - bk;
                let isUp = cur > bk;
                let showNum = (isUp ? '+' : '') + compNum;
                data[0] = desIdx;
                data[1] = showNum;
                isUp ? showData.push(data) : lowData.push(data);
            }
        }

        /**战力 */
        let curZhanli = SDPlayer.getFightScore(MyServer.sdPlayer);
        if (this.bkZhanliAttr > 0) {
            pushData(curZhanli, this.bkZhanliAttr, -1);
        }
        /**魔法 */
        let curMama = out[E_GameBaseAttr.mana];
        if (this.bkmamaAttr > 0) {
            pushData(curMama, this.bkmamaAttr, E_GameBaseAttr.mana);
        }

        /**面板属性 */
        if (this.attrMap.getValues().length > 0) {
            for (let i = E_GameBaseAttr.phyAtk; i <= E_GameBaseAttr.hp; ++i) {
                let num: number = out[i];
                /**未穿戴前的数据 */
                let bkNum: number = this.attrMap.get(i) ? this.attrMap.get(i) : 0;
                /**穿戴后的数据 */
                let curNum: number = num;
                pushData(curNum, bkNum, i);
            }
        }
        /**赋值属性下降的数据 */
        for (let i = 0; i < lowData.length; ++i) {
            showData.push(lowData[i]);
        }
        /**创建显示列表 */
        for (let i = 0; i < showData.length; ++i) {
            /**属性名称描述索引 */
            let idx: number = showData[i][0];
            /**属性值*/
            let numStr: string = showData[i][1];
            let attrName: string = WndDescUtils.getAttrDesc(idx) + ':';
            /**-战力名称特殊显示 */
            if (idx == -1) {
                attrName = LanguageUtils.getV(1511);
            }
            let child: cc.Node = cc.instantiate(item);
            child.active = true;
            child.parent = this.detailRoot;
            child.x = 0
            let targetY: number = i * -child.height - 10;
            cc.tween(child)
                .delay(i * 0.1)
                .to(0.3, { y: targetY, opacity: 255 })
                .call(() => {
                    let update = () => {
                        child.destroy();
                        ITimer.clear(child, update)
                    }
                    ITimer.frameOnce(60, child, update);
                })
                .start();
            let title: cc.Node = child.children[0].children[0];
            let numNode: cc.Node = child.children[0].children[1];
            title.getComponent(cc.Label).string = attrName;
            numNode.getComponent(cc.Label).string = numStr;
            let isUp = numStr.indexOf('-') >= 0 ? false : true;
            let color: string = isUp ? '6fff1c' : 'ff4f20';
            if (idx === -1) {
                title.color = new cc.Color().fromHEX('fff21b');
            }
            numNode.color = new cc.Color().fromHEX(color);
        }
        this.detailRoot.active = isShowView;
        /**备份数据 */
        for (let i = E_GameBaseAttr.phyAtk; i <= E_GameBaseAttr.hp; ++i) {
            let num: number = out[i];
            this.attrMap.put(i, num);
        }
        this.bkZhanliAttr = curZhanli;
        this.bkmamaAttr = curMama;
    }

    /**初始化面板属性 */
    private initAttr() {
        if (!MyServer.sdPlayer) {
            return;
        }

        const outList = [];
        const skillIDLevels = SDPlayer.getPlayerSkillIdLevels(MyServer.sdPlayer, []);
        SDPlayer.getPlayerAttrs(MyServer.sdPlayer, skillIDLevels, outList);
        this.showAttrCompView(outList);
        this.attk_phy.string = '物理:' + StringUtils.getBigNumberShow(outList[E_GameBaseAttr.phyAtk]);
        this.attk_fire.string = '火焰:' + StringUtils.getBigNumberShow(outList[E_GameBaseAttr.fireAtk]);
        this.attk_ice.string = '冰冻:' + StringUtils.getBigNumberShow(outList[E_GameBaseAttr.iceAtk]);
        this.attk_shand.string = '闪电:' + StringUtils.getBigNumberShow(outList[E_GameBaseAttr.lightAtk]);

        this.def_phy.string = '物理:' + (outList[E_GameBaseAttr.phyDef] / 100) + '%';
        this.def_fire.string = '火焰:' + (outList[E_GameBaseAttr.fireDef] / 100) + '%';
        this.def_ice.string = '冰冻:' + (outList[E_GameBaseAttr.iceDef] / 100) + '%';
        this.def_shand.string = '闪电:' + (outList[E_GameBaseAttr.lightDef] / 100) + '%';
    }

    //更新按钮状态
    private changeBtnFrames(idx: number): void {
        if (idx === this.lastClickBtnIdx) {
            return;
        }
        for (let i = 0; i < this.btnList.length; ++i) {
            if (idx == i) {
                this.lastClickBtnIdx = idx;
                Loader.loadDynamicSprite(this.btnList[i], 'images/zhuangbei/zhuangbei_yeqian_01');
            } else {
                Loader.loadDynamicSprite(this.btnList[i], 'images/zhuangbei/zhuangbei_yeqian_02');
            }
        }
    }


    /**
     * 已穿装备
     */
    private initWear(): void {
        //更新信息
        const updateWear = (pos: E_EquipPos, isFirst?: boolean) => {
            const em = MyServer.sdPlayer.equipManager;
            const wid = em.getWear(pos);
            const equipBgNode = this.getWearNode(pos);
            let cell = this.wearedNodeList[pos];

            if (wid === 0) {
                equipBgNode.active = true;
                if (cell) {
                    cell.active = false;
                }
            }
            else {
                equipBgNode.active = false;
                if (!cell) {
                    const res = NodeUtils.getChildByName(this.node, 'wupinkuang_03');
                    cell = this.wearedNodeList[pos] = NodeUtils.instantiate(res);
                    cell.x = equipBgNode.x;
                    cell.y = equipBgNode.y;
                    cell.zIndex = 1;//node.zIndex;
                    equipBgNode.parent.addChild(cell);
                }
                cell.opacity = 255;
                cell.active = true;
                ComItemNodeUtils.updateInfo(E_ItemType.Equip, wid, cell, null);
                this.setTouchInfo(E_ItemType.Equip, wid, cell, equipBgNode);

                if (isFirst !== true) {
                    cell.scale = 1.5
                    let spine: Spine = cell.getChildByName('sp') as Spine;
                    if (spine) {
                        spine.removeFromParent();
                        spine.destroy();
                    }
                    Spine.createAsync('zhuangbeitihuan/zhuangbeitihuan', (sp: Spine) => {
                        if (!sp) {
                            return;
                        }
                        sp.zIndex = 1;
                        sp.name = 'sp';
                        cell.addChild(sp);
                        cc.tween(cell)
                            .to(0.3, { scale: 1 })
                            .start();
                        sp.play('zhuangbeitihuan', false);
                    }, cell);
                }
            }
        };

        for (let i = E_EquipPos.Unknown + 1; i < E_EquipPos.EnumCount; i++) {
            updateWear(i, true);
        }

        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_OnOff), this.node, updateWear);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Update), this.node, (id: number) => {
            const equip = MyServer.sdPlayer.equipManager.getEquip(id);
            if (!equip) {
                return;
            }
            const config = CDEquipment.getData(equip.configId);
            if (!config) {
                return;
            }
            const pos = config.group;
            const wid = MyServer.sdPlayer.equipManager.getWear(pos)
            if (wid === id) {
                updateWear(pos);
            }
        });
    }

    /**
     * 8个部位点击相关
     * @param type 类型
     * @param id  id
     * @param cell 装备item
     * @param equipBgNode 当前穿戴节点
     */
    private setTouchInfo(type, id, cell, equipBgNode) {
        /**点击开始时间 */
        let clickStartTime = null;
        /**是否可以拖动物品*/
        let isMoveItem = false;
        /** 是否可以创建物品*/
        let isCreateItem = false;
        /** 新的拖动item节点*/
        let newItem: cc.Node = null;

        /**当手指触点落在目标节点区域内时 */
        const _onTouchStart = (e) => {
            clickStartTime = ITimer.getClientTime();
        }

        /**当手指在屏幕上移动时 */
        const _onTouchMove = (e) => {
            if (isMoveItem) {
                if (isCreateItem) {
                    //创建拖拽的物品ICON
                    newItem = cc.instantiate(cell);
                    ComItemNodeUtils.updateInfo(type, id, newItem, null);
                    this.node.addChild(newItem);
                    cell.opacity = 0;
                    equipBgNode.active = true;
                    isCreateItem = false;
                }
                let local = e.getLocation();
                let nodep = cc.v3(local.x, local.y);
                let np = this.node.parent.convertToNodeSpaceAR(nodep);
                if (newItem && cc.isValid(newItem)) {
                    newItem.setPosition(np);
                }
            }

            //拖拽物品
            if (clickStartTime > 0
                && !newItem
                && ITimer.getClientTime() - clickStartTime >= 200) {
                isCreateItem = true;
                isMoveItem = true;
            }
        }

        /**移除复制的武器Item */
        const destoryNewItem = (checkClick: boolean) => {
            if (checkClick && clickStartTime > 0 && !isMoveItem) {
                WndEquipDetail.open(id);
            }

            isMoveItem = false;
            clickStartTime = 0;

            if (newItem) {
                this.takeOffEquip(cc.v2(newItem.x, newItem.y), id, cell, equipBgNode);
                newItem.destroy();
                newItem = null;
            }
        };

        Button.removeDefaultListener(cell);
        Button.addDefaultListener(
            cell,
            null,
            null,
            _onTouchStart,
            _onTouchMove,
            () => {
                destoryNewItem(true);
            },
            () => {
                destoryNewItem(false);
            }
        );
    }

    /**
     * 获取穿戴位置
     * @param pos 
     * @returns 
     */
    private getWearNode(pos: E_EquipPos): cc.Node {
        switch (pos) {
            case E_EquipPos.Helmet: return this.helmet;
            case E_EquipPos.Necklace: return this.necklace;
            case E_EquipPos.Ring: return this.ring;
            case E_EquipPos.Clothes: return this.clothes;
            case E_EquipPos.Glove: return this.glove;
            case E_EquipPos.Weapon: return this.weapon;
            case E_EquipPos.Shield: return this.shield;
            case E_EquipPos.Shoes: return this.shoes;
            default: return null;
        }
    }

    /**是否在判定范围内
     * 
     * @param targetNode 目标节点
     * @param point    拖动坐标点
     */
    isContainsRect(targetNode: cc.Node, point: cc.Vec2): boolean {
        let x = targetNode.x - (targetNode.width / 2);
        let y = targetNode.y - (targetNode.height / 2);
        let rect = cc.rect(x, y, targetNode.width, targetNode.height);
        let isContains = rect.contains(point);
        return isContains;
    }

    /**拖动卸装备
     * 
     * @param point 松开位置
     * @param eId   装备ID
     * @param cell   当前点击的部位Item
     */
    public takeOffEquip(point: cc.Vec2, eId: number, cell: cc.Node, equipBgNode: cc.Node) {
        let targetNode = this.node.getChildByName('zhuangbei_ diban');
        let isContains = this.isContainsRect(targetNode, point);
        //松手位置是否在指定装备位置
        if (isContains) {
            this.removeEquip(eId, cell);
        }
        else {
            cell.opacity = 255;
            equipBgNode.active = false;
        }
    }


    /**拖动穿装备
     * 
     * @param point 松开位置
     * @param eId   装备ID
     */
    public waearEquip(point: cc.Vec2, eId: number) {
        const equip = MyServer.sdPlayer.equipManager.getEquip(eId);
        const config = CDEquipment.getData(equip.configId);
        const pos = config.group;
        let targetNode = this.getWearNode(pos);
        let isContains = this.isContainsRect(targetNode, point);
        //松手位置是否在指定装备位置
        if (isContains) {
            //当前松手位置已装备的ID
            const wid = MyServer.sdPlayer.equipManager.getWear(pos);
            if (wid > 0) {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Resume), wid);
            }
            if (wid !== eId) {
                this.wearEquip(eId);

            }

        }
    }


    /**
     * 卸下装备
     * @param id 
     * @param cell 
     */
    protected removeEquip(id: number, cell: cc.Node): void {
        IAsync.on(Proto.reqRemoveEquip(id), this, (code: number) => {
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Resume), id);
            IAsync.dispatch(EquipUIComp.EQUIPUICOMP_UPDATE_SHORT_DETAIL, this);
            if (code > 0) {
                SuspendTip.add('装备未穿戴');
            }
            return true;
        });
    }


    /**
     * 穿戴装备
     * @param id 
     */
    protected wearEquip(id: number): void {
        IAsync.on(Proto.reqWearEquip(id), this, (code: number, msg: any) => {
            AudioMgr.play('equip_chuandai', null, false, E_Consts.EFFGROUP);
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Hide), id);
            IAsync.dispatch(EquipUIComp.EQUIPUICOMP_UPDATE_SHORT_DETAIL, this);
            switch (code) {
                case 1:
                    SuspendTip.add('玩家等级未达到' + msg.i + '级');
                    break;
                case 2:
                    SuspendTip.add('已达最大穿戴上限' + msg.i + '件');
                    break;
                default:
                    break;
            }
            return true;
        });
    }
}
