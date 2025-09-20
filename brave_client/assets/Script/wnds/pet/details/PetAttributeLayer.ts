import { AudioMgr } from "../../../api/audio/AudioMgr";
import { IAsync } from "../../../api/event/IAsync";
import { Loader } from "../../../api/io/Loader";
import { Button } from "../../../api/nodes/button/Button";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../../api/nodes/utils/ScrollViewUtils";
import { HashMap } from "../../../api/struct/HashMap";
import { ITimer } from "../../../api/timer/ITimer";
import { ApiUtils } from "../../../api/utils/ApiUtils";
import { StringUtils } from "../../../api/utils/StringUtils";
import { E_Consts } from "../../../consts/Consts";
import { E_PetGlobal } from "../../../data/defs/pet/E_PetGlobal";
import { CDItem } from "../../../data/excel/CDItem";
import { CDMath, E_CDMath } from "../../../data/excel/CDMath";
import { CDPet } from "../../../data/excel/CDPet";
import { CDPetGlobal } from "../../../data/excel/CDPetGlobal";
import { CDPetLv, E_CDPetLv } from "../../../data/excel/CDPetLv";
import { MyServer } from "../../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../../data/RedSpot";
import { SDPet } from "../../../data/server/SDPet";
import { Pet } from "../../../data/struct/Pet";
import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import { Proto } from "../../../proto/Proto";
import { ColorUtils } from "../../../utils/ColorUtils";
import { ComItemNodeUtils } from "../../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { SuspendTip } from "../../com/SuspendTip";
import { WndDescUtils } from "../../utils/WndDescUtils";
import { WndIconUtils } from "../../utils/WndIconUtils";

/**
 * 宠物界面-属性
 */
export class PetAttributeLayer extends cc.Node {
    /**预制节点 */
    protected prefabNode: cc.Node = null;
    /**宠物id */
    protected petId = 0;


    /**
     * 构造
     * @param cb 
     */
    public constructor(id: number, cb: Function) {
        super();
        this.petId = id;
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/pet/pet_attribute', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);
            cb && cb();

            //初始化ui
            this.prefabNode = node;
            this.initUI();
        });
    }


    /**初始化ui */
    protected initUI(): void {
        const node = this.prefabNode;

        let pet: Pet = null;
        let levelConfig: CDPetLv = null;
        let costMap = new HashMap<number, number>();

        //更新消耗
        {
            const updateCost = () => {
                pet = MyServer.sdPlayer.petManager.getPet(this.petId);
                if (!pet) {
                    return;
                }
                levelConfig = CDPetLv.getData(pet.petLevel);
                if (!levelConfig) {
                    return;
                }
                costMap.clear();
                for (let i = 0; i < 3; i++) {
                    const costItemNum = levelConfig.getAttr(E_CDPetLv.costINum1 + i);
                    if (0 === costItemNum) {
                        continue;
                    }
                    const costItemID = CDPetGlobal.getData(E_PetGlobal.LevelUpCostItem1 + i).value;
                    costMap.put(costItemID, costItemNum);
                }
            }
            updateCost();
            IAsync.on(Pet.TOTAL_EVENT_ID, node, (k: number) => {
                if (k === this.petId) {
                    updateCost();

                }
            });
        }

        //升级
        PetAttributeLayer.initCostBtn(node, this.petId, costMap, () => {
            let petLv = CDPetLv.getData(pet.petLevel);
            let reqPL = petLv ? petLv.reqPlayerLv : 1;
            let pL = MyServer.sdPlayer.playerInfo.level;
            /**满足角色等级 */
            let isReqPlayerLv = reqPL <= pL;
            if (!isReqPlayerLv) {
                let des = LanguageUtils.getV(5200903);
                des = des.replace('%s', reqPL.toString());
                SuspendTip.add(des);
            } else {
                this.levelUpPet(this.petId);
            }


        }, E_RedEvent.RedPoint_Pet_levelUp_Update);

        //消耗
        PetAttributeLayer.initCost(node, this.petId, costMap);

        //滚动说明列表
        this.initScrollView();
    }

    /**
 * 满级后不显示消耗道具
 * @param petID 
 */
    private setShowCost(petID: number) {
        const pet = MyServer.sdPlayer.petManager.getPet(petID);
        let isMax = SDPet.isPetEvolutionMax(pet);
        let root = this.prefabNode.getChildByName('cost_bg');
        const btn = NodeUtils.getChildByName(this.prefabNode, 'btn_levelup');

        root.active = !isMax;
        if (isMax) {
            btn.gray = true;
            //  Button.removeDefaultListener(btn);
        }
    }


    /**
     * 初始化滚动说明列表
     */
    protected initScrollView(): void {
        const ctrl = PetAttributeLayer.initPetScrollView(
            this.prefabNode,
            this.petId,
            (pet: Pet, petConfig: CDPet) => {
                ctrl.addTitle('基础属性');
                ctrl.addMath(petConfig.baseMath + pet.petLevel);
                ctrl.addTitle('天赋属性');
                ctrl.addMath(petConfig.talentMath + pet.evolutionLevel);
            }
        );
        ctrl.update();
    }


    /**
     * 升级宠物
     * @param petId 
     */
    protected levelUpPet(petId: number): void {
        IAsync.on(Proto.reqPetLevelUp(petId), this, (code: number, id: number, level: number) => {
            if (code === 0) {
                SuspendTip.add('恭喜宠物成功升到' + level + '级');
                AudioMgr.play('pet_change', null, false, E_Consts.EFFGROUP);
            }
            else if (code === 2) {
                SuspendTip.add('宠物已达到最高等级');
            }
            this.setShowCost(this.petId);
            return true;
        });
    }


    /**
     * 升级按钮
     * @param node 
     * @param petId 
     * @param costMap 
     * @param click 
     */
    public static initCostBtn(node: cc.Node, petId: number, costMap: HashMap<number, number>, click: (id: number) => void, type: E_RedEvent): void {
        const btn = NodeUtils.getChildByName(node, 'btn_levelup');
        RedSpot.addRedPoint(btn, [type], RED_TYPE.common, false, petId);
        Button.addDefaultListener(btn,
            () => {
                click(petId);
            },
            cc.Button.Transition.COLOR
        );
        const pet = MyServer.sdPlayer.petManager.getPet(petId);
        const update = () => {
            let enough = true;
            const ks = costMap.getKeys();
            const vs = costMap.getValues();
            for (let i = 0, len = ks.length; i < len; i++) {
                let item = CDItem.getData(ks[i]);
                let itemNum = MyServer.sdPlayer.getItemNum(ks[i]);
                if (item && itemNum < vs[i]) {
                    enough = false;
                    break;
                }
            }
            let petLv = CDPetLv.getData(pet.petLevel);
            let reqPL = petLv ? petLv.reqPlayerLv : 1;
            let pL = MyServer.sdPlayer.playerInfo.level;
            let isMax = SDPet.isPetEvolutionMax(pet);
            let isReqPlayerLv = reqPL <= pL;
            let isCanClick = (!enough || isMax) && isReqPlayerLv;
            btn.gray = isCanClick;
            if (isCanClick) {
                Button.removeDefaultListener(btn);
            }
        };
        update();
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), btn, (k: number) => {
            if (costMap.getKeys().indexOf(k) >= 0) {
                ITimer.callLater(btn, update);
            }
        });
        IAsync.on(Pet.TOTAL_EVENT_ID, btn, (k: number) => {
            if (k === petId) {
                ITimer.callLater(btn, update);
            }
        });
    }


    /**
     * 初始化消耗相关
     * @param node 
     * @param petId 
     * @param costMap 
     */
    public static initCost(node: cc.Node, petId: number, costMap: HashMap<number, number>): void {
        const costBg = NodeUtils.getChildByName(node, 'cost_bg');
        const chs = costBg.children;
        const prefab = chs[0];
        const numColor = NodeUtils.getChildByName(prefab.children[0], 'pinzhi').color;
        prefab.active = false;

        const update = () => {
            const ks = costMap.getKeys();
            const vs = costMap.getValues();
            const len = ks.length;
            let count = 0;

            for (let i = 0; i < len; i++) {
                const config = CDItem.getData(ks[i]);
                if (!config) {
                    continue;
                }

                let item = chs[count + 1];
                if (!item) {
                    item = NodeUtils.instantiate(prefab);
                    item.zIndex = count + 1;
                    item.active = true;
                    //item.children[0].scale = item.width / item.children[0].width;
                    costBg.addChild(item);
                }

                ComItemNodeUtils.updateInfo(config.itemType, ks[i], item.children[0], undefined, 0);

                //消耗数字
                const numl = NodeUtils.getChildByName(item, 'pinzhi').getComponent(cc.RichText);
                const have = MyServer.sdPlayer.getItemNum(ks[i]);
                let color = have < vs[i] ? cc.Color.RED : cc.Color.GREEN;
                let richAddColor = ColorUtils.addRichTextColor(StringUtils.getBigNumberShow(have), color);
                let finalStr = StringUtils.getBigNumberShow(vs[i]) + '/' + richAddColor;
                numl.string = ColorUtils.addRichTextOutline(finalStr, cc.Color.BLACK, 2);
                numl.node.color = vs[i] > have[i] ? cc.Color.RED : numColor;
                numl.node.active = true;
                count++;
            }
            for (let i = count + 1; i < chs.length; i++) {
                chs[i].active = false;
            }
        };
        update();
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), costBg, (k: number) => {
            if (costMap.getKeys().indexOf(k) >= 0) {
                ITimer.callLater(costBg, update);
            }
        });
        IAsync.on(Pet.TOTAL_EVENT_ID, costBg, (k: number) => {
            if (k === petId) {
                ITimer.callLater(costBg, update);
            }
        });
    }


    /**显示属性百分比 */
    private static isShowPercent(i: number): boolean {
        if (i === E_CDMath.fireDef
            || i === E_CDMath.hit
            || i === E_CDMath.dribble
            || i === E_CDMath.quick
            || i === E_CDMath.crit
            || i === E_CDMath.iceDef
            || i === E_CDMath.lightDef
            || i === E_CDMath.block
            || i === E_CDMath.dodge
            || i === E_CDMath.res
            || i === E_CDMath.phyAtkPercent
            || i === E_CDMath.fireAtkPercent
            || i === E_CDMath.iceAtkPercent
            || i === E_CDMath.lightAtkPercent
            || i === E_CDMath.hpPercent
            || i === E_CDMath.manaPercent
            || i === E_CDMath.hpRegenPercent
            || i === E_CDMath.manaRegenPercent
            || i === E_CDMath.dribbleRegenPercent
            || i === E_CDMath.dodgeRegenPercent
            || i === E_CDMath.critRegenPercent
            || i === E_CDMath.blockRegenPercent) {
            return true;
        }
        return false;
    }

    /**
     * 初始化滚动说明列表
     * @param node 
     * @param petId 
     * @param updateCb 
     * @returns 
     */
    public static initPetScrollView(
        node: cc.Node,
        petId: number,
        updateCb: (pet: Pet, petConfig: CDPet) => void
    ): {
        addTitle: (title: string) => void,
        addMath: (mathId: number, nextMathId?: number) => void,
        addItems: (list: cc.Node[] | cc.Node) => void,
        update: () => void
    } {
        const svNode = NodeUtils.getChildByName(node, 'scroll_view_root');
        const effect = NodeUtils.getChildByName(node, 'pet_math_effect');
        NodeUtils.updateAlignment(effect);
        effect.active = false;

        const itemList: cc.Node[] = [];
        const ctrl = ScrollViewUtils.createItems(
            svNode,
            (idx: number, size: cc.Size) => {
                size.width = itemList[idx].width;
                size.height = itemList[idx].height;
            },
            (idx: number, parent: cc.Node) => {
                const item = itemList[idx];
                if (parent === item.parent
                    && parent.children[0] === item) {
                    return;
                }
                item.removeFromParent();
                item.zIndex = 1;
                parent.removeAllChildren(false);
                parent.addChild(item);
            },
            true
        );

        //
        let pet: Pet = null;
        let petConfig: CDPet = null;

        //添加标题
        const addTitle = (title: string) => {
            const t = NodeUtils.instantiate(effect.children[0]);
            t.y = 0;
            t.children[1].getComponent(cc.Label).string = title;
            itemList.push(t);
        };

        //添加属性
        const addMath = (mathId: number, nextMathId?: number) => {
            const config = CDMath.getData(mathId);
            if (!config) {
                console.error('pet attribute math config not found , mathId = ' + mathId);
                return;
            }

            const nextConfig = nextMathId ? CDMath.getData(nextMathId) : null;

            let count = 0;
            let content: cc.Node = null;
            for (let i = E_CDMath.id + 1; i < E_CDMath.EnumCount; i++) {
                const v = config.getAttr(i);
                let isShowPer = this.isShowPercent(i);

                const nextv = nextConfig ? nextConfig.getAttr(i) : 0;
                if (0 === v) {
                    if (nextv === v) {
                        continue;
                    }
                }
                if (0 === count % 2) {
                    content = NodeUtils.instantiate(effect.children[1]);
                    content.y = 0;
                    itemList.push(content);
                    const chs = content.children;
                    chs[0].active = count % 4 >= 2;
                    for (let i = 1; i < chs.length; i++) {
                        chs[i].active = false;
                    }
                }

                const chs = content.children;
                const cellCount = chs.length - 1;
                const cell: cc.Node = chs[1 + (count % cellCount)];
                cell.active = true;
                const cellChs = cell.children;
                Loader.loadDynamicSprite(cellChs[0], WndIconUtils.getMathIconUrl(i));
                let des = v;
                if (isShowPer) {
                    des = (v / 100) + '%';
                } else {
                    des = StringUtils.getBigNumberShow(v);
                }
                cellChs[1].getComponent(cc.Label).string = WndDescUtils.getAttrDesc(i) + (v > 0 ? '+' : '-') + des;
                count++;
            }
        };

        const addItems = (list: cc.Node[] | cc.Node) => {
            if (!list) {
                return;
            }
            if (Array.isArray(list)) {
                for (let i = 0, len = list.length; i < len; i++) {
                    itemList.push(list[i]);
                }
            }
            else {
                itemList.push(list);
            }
        };

        //更新
        const update = () => {
            for (let i = itemList.length - 1; i >= 0; i--) {
                itemList[i].destroy();
            }

            itemList.length = 0;

            pet = MyServer.sdPlayer.petManager.getPet(petId);
            if (!pet) {
                return;
            }
            petConfig = CDPet.getData(pet.configId);
            if (!petConfig) {
                return;
            }

            updateCb(pet, petConfig);

            ctrl.resetCapacity(itemList.length);
            ctrl.updateAll();
        };

        IAsync.on(Pet.TOTAL_EVENT_ID, svNode, (k: number) => {
            if (k === petId) {
                ITimer.callLater(svNode, update);
            }
        });

        return {
            addTitle: addTitle,
            addMath: addMath,
            addItems: addItems,
            update: update
        };
    }
}