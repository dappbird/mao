import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDMath, E_CDMath } from "../../data/excel/CDMath";
import { CDPet } from "../../data/excel/CDPet";
import { CDPetWakeStage } from "../../data/excel/CDPetWakeStage";
import { CEMath } from "../../data/excel_extend/CEMath";
import { Pet } from "../../data/struct/Pet";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndDescUtils } from "../utils/WndDescUtils";

/**
 * 宠物-觉醒说明
 */
export class WndPetWakeLevel extends PrefabUIWnd {

    protected pet: Pet = null;
    protected stage: number = 1;

    /**
     * 初始化窗体
     */
    public init(pet: Pet, stage: number): void {
        if (!pet) {
            SuspendTip.add('未找到宠物数据');
            this.close();
            return;
        }
        this.pet = pet;
        this.stage = stage || 1;
        this.loadUIPrefab('pet/pet_awaken_level');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node.children[0]], this);

        //标题
        {
            const word = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            const config = CDPetWakeStage.getData(this.stage);
            let titleStr = config.name > 0 ? LanguageUtils.getV(config.name) : 'undefined'
            word.string = LanguageUtils.getV(457) + ':' + titleStr;
        }

        //阵型信息
        this.initScrollView(node);
    }


    /**
    * 初始化滚动列表
    * @param node 
    */
    protected initScrollView(node: cc.Node): void {
        const scrollRoot = NodeUtils.getChildByName(node, 'scroll_view_root');
        const prefab = NodeUtils.getChildByName(node, 'cell');
        const wsConfig = CDPetWakeStage.getData(this.stage);
        const list: any[] = [];

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < list.length) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, id: number, cell: cc.Node, idx: number) => {
            const bg1 = NodeUtils.getChildByName(cell, 'bg');
            const bg2 = NodeUtils.getChildByName(cell, 'bg2');
            const title = NodeUtils.getChildByName(cell, 'title');
            const content = NodeUtils.getChildByName(cell, 'content');

            const data: any[] = list[idx];
            if (0 === data[0]) {
                bg1.active = false;
                title.active = true;
                content.active = false;
                title.children[0].getComponent(cc.Label).string = data[1] as string;
            }
            else {
                let tidx = 1;
                for (let i = idx - 1; i >= 0; i--) {
                    if (list[i][0] === 0) {
                        tidx = i;
                        break;
                    }
                }
                bg1.active = (idx - tidx) % 2 === 1;
                title.active = false;
                content.active = true;

                content.children[0].getComponent(cc.Label).string = WndDescUtils.getAttrDesc(CEMath.getGameAttrTypeByExcelType(data[1])) + LanguageUtils.getV(460);

                const rs = content.children[1].children;
                rs[0].getComponent(cc.Label).string = StringUtils.getBigNumberShow(data[2]);//策划规定隐藏
                rs[2].getComponent(cc.Label).string = StringUtils.getBigNumberShow(data[3]);//提升值
                rs[1].scaleY = data[3] > 0 ? 1 : -1;
            }
            bg2.active = !bg1.active;
        };

        //LV1初始
        const addCmp = (lv1: number, lv2: number) => {
            const m1 = CDMath.getData(lv1); //初始
            const m2 = CDMath.getData(lv2); //满级
            if (!m1 && !m2) {
                console.error('宠物math找不到配置 id1 = ' + lv1 + ', id2 = ' + lv2);
                return;
            }
            for (let i = E_CDMath.id + 1, len = E_CDMath.EnumCount; i < len; i++) {
                const v1 = m1 ? m1.getAttr(i) : 0;
                const v2 = m2 ? m2.getAttr(i) : 0;
                if (v2 - v1 !== 0) {
                    list.push([1, i, v1, v2 - v1]);
                }
            }
        };

        //基础觉醒id
        const wakeMath = CDPet.getData(this.pet.configId).wakeMath;
        const startLevel = wakeMath + wsConfig.startLevel;      //初始属性值math
        const endLevel = wakeMath + wsConfig.endLevel;          //满级属性值math
        const wakeLevel = wakeMath + wsConfig.wakeLevel;        //觉醒属性值math

        list.push([0, '该阶段满级效果']);
        addCmp(startLevel, endLevel);

        list.push([0, '该阶段突破觉醒效果']);
        addCmp(endLevel, wakeLevel);

        const ctrl = ScrollViewUtils.createCells(scrollRoot, prefab, getCellTypeID, updateCell, true, { rowColSize: 1, cellDx: 10, cellDy: 10 });
        ctrl.resetCapacity(list.length);
    }
}