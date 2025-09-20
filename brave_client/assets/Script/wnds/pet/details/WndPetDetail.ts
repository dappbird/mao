import { IAsync } from "../../../api/event/IAsync";
import { Loader } from "../../../api/io/Loader";
import { MathUtils } from "../../../api/math/MathUtils";
import { Button } from "../../../api/nodes/button/Button";
import { Spine } from "../../../api/nodes/Spine";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { PageViewUtils } from "../../../api/nodes/utils/PageViewUtils";
import { ITimer } from "../../../api/timer/ITimer";
import { StringUtils } from "../../../api/utils/StringUtils";
import { E_PetGlobal } from "../../../data/defs/pet/E_PetGlobal";
import { E_FunctionUnLockId } from "../../../data/defs/unlock/E_FunctionUnLockId";
import { CDPet } from "../../../data/excel/CDPet";
import { CDPetGlobal } from "../../../data/excel/CDPetGlobal";
import { CDPetRank } from "../../../data/excel/CDPetRank";
import { CDSkill } from "../../../data/excel/CDSkill";
import { MyServer } from "../../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../../data/RedSpot";
import { SDPet } from "../../../data/server/SDPet";
import { E_Pet, Pet } from "../../../data/struct/Pet";
import { Proto } from "../../../proto/Proto";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { PrefabUIWnd } from "../../com/PrefabUIWnd";
import { SuspendTip } from "../../com/SuspendTip";
import { WndRune } from "../../rune/WndRune";
import { LockFunctionUtils, lockType } from "../../utils/LockFunctionUtils";
import { WndIconUtils } from "../../utils/WndIconUtils";
import { PetLayer } from "../PetLayer";
import { skillDesType, WndskillDetail } from "../WndskillDetail";
import { PetAttributeLayer } from "./PetAttributeLayer";
import { PetEquipmentLayer } from "./PetEquipLayer";
import { PetEvolutionLayer } from "./PetEvolutionLayer";
import { PetWakeLayer } from "./PetWakeLayer";


/**页面索引类型 */
const enum E_PageIndex {
    /**属性 */
    Attribute,
    /**装备 */
    Equip,
    /**进化 */
    Evolution,
    /**觉醒 */
    Wake,
    /**枚举数量 */
    EnumCount
}



/**
 * 宠物-详情
 */
export class WndPetDetail extends PrefabUIWnd {
    /**初始宠物id */
    protected petInitID = 0;
    /**当前选中的页面类型 */
    protected pageSelectedIndex: E_PageIndex = -1;
    /**选中宠物的id */
    protected pageSelectedPetId = -1;
    /**页面对应的id */
    protected infoPetIds: number[] = [];
    /**页面 */
    protected infoPages: cc.Node[] = [];
    private isLevelUp: boolean = false;


    /**
     * 初始化窗体
     */
    public init(id: number): void {
        this.petInitID = id;
        this.fullScreen = true;
        NodeUtils.addDefaultWidget(this);
        this.loadUIPrefab('pet/pet_common');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(
                btn,
                () => {
                    this.close();
                },
                cc.Button.Transition.COLOR
            );
        }

        //底部按钮
        let click: (idx: number) => void = null;
        {
            click = (idx: number) => {
                for (let i = 0; i < len; i++) {
                    btns[i].getComponent(cc.Sprite).spriteFrame = i === idx ? selSp : unselSp;
                }
                this.selectPage(idx);
            };
            const btns = NodeUtils.getChildByName(node, 'bottom_btns').children;
            if (btns.length !== E_PageIndex.EnumCount) {
                console.error('WndPetDetail bottom_btns length !== E_PageIndex.EnumCount');
            }
            let selSp: cc.SpriteFrame = null;
            let unselSp: cc.SpriteFrame = null;
            const len = btns.length;
            for (let i = 0; i < len; i++) {
                if (i === 0) {
                    selSp = btns[i].getComponent(cc.Sprite).spriteFrame;
                }
                else if (i === 1) {
                    unselSp = btns[i].getComponent(cc.Sprite).spriteFrame;
                }
                let unLockIDList: E_FunctionUnLockId[] = [-1, E_FunctionUnLockId.petEquip,
                E_FunctionUnLockId.petjinhua, E_FunctionUnLockId.petwake]
                let lockID = unLockIDList[i];
                if (lockID > 0) {
                    LockFunctionUtils.listenUnLockState(MyServer.sdPlayer, btns[i], lockID, lockType.gray);
                }
                Button.addDefaultListener(btns[i], () => {
                    let cb = () => {
                        click(i);
                    }
                    LockFunctionUtils.isShowLockTips(lockID, cb);
                });
            }
        }


        //翻页框
        this.initPageView();

        //初始化页面
        {

            const st = Loader.getLocalStorage(WndPetDetail.detailSelectedPageIndex + '_' + MyServer.sdPlayer.playerId) || '0';
            click(MathUtils.clamp(parseInt(st), 0, E_PageIndex.EnumCount - 1));
        }


    }


    /**初始化宠物动画
     * 
     * @param node 节点
     * @param id 宠物ID
     */
    private initSpine(node: cc.Node, id: number) {
        let spineNode = NodeUtils.getChildByName(node, 'pet_spineNode');
        let pet = MyServer.sdPlayer.petManager.getPet(id);
        let spineUrl = SDPet.getSpineUrl(pet);
        let isPlay = false;
        let spine: Spine = null;
        const playIdle = () => {
            if (!spine) {
                return;
            }
            isPlay = true;
            spine.play('idle', true);
        }

        const playAttack = () => {
            if (!spine) {
                return;
            }
            isPlay = false;
            spine.play('attack_01', false);
            spine.onceAutoHold(playIdle, 0, false);
        }

        Spine.createAsync(spineUrl, (sp: Spine) => {
            if (!sp) {
                return;
            }
            spine = sp;
            sp.name = 'sp';
            sp.zIndex = 1;
            sp.scale = 2
            spineNode.removeAllChildren();
            spineNode.addChild(sp);
            playIdle();
        }, spineNode);
        let clickNode = NodeUtils.getChildByName(node, 'clickNode');
        Button.removeDefaultListener(clickNode)
        Button.addDefaultListener(clickNode, () => {
            if (isPlay) {
                playAttack();
            }

        }, cc.Button.Transition.NONE)
    }


    /**
     * 滚动页面
     */
    protected initPageView(): void {
        const node = NodeUtils.getChildByName(this.prefabUINode, 'page_view_root');
        const prefab = NodeUtils.getChildByName(this.prefabUINode, 'cell');

        //前后按钮
        {
            const prev = NodeUtils.getChildByName(this.prefabUINode, 'btn_prev');
            const next = NodeUtils.getChildByName(this.prefabUINode, 'btn_next');
            PageViewUtils.setCtrl(node, prev, next);
        }

        //id列表
        const idList = SDPet.getIdList(MyServer.sdPlayer, PetLayer.petPosType, PetLayer.petSortType);

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = 1;
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };
        /**是否播放升级特效 */
        let isPlayEff = false;
        const updateCell = (_: number, id: number, cell: cc.Node) => {
            const pm = MyServer.sdPlayer.petManager;
            const pet = pm.getPet(id);
            if (!pet) {
                return;
            }
            const config = CDPet.getData(pet.configId);
            if (!config) {
                return;
            }

            //名称 + 战力
            {
                const pet_name = NodeUtils.getChildByName(cell, 'pet_name').getComponent(cc.Label);
                pet_name.string = LanguageUtils.getV(config.name);
                const ps = NodeUtils.getChildByName(cell, 'pet_score')
                const pet_score = ps.getComponent(cc.Label);
                pet_score.string = StringUtils.getBigNumberShow(SDPet.getFightScore(MyServer.sdPlayer, id));
                let spineNode = ps.getChildByName('sp') as Spine;
                let cellSpine = cell.getChildByName('pet_bg').getChildByName('sp') as Spine;
                if (spineNode && isPlayEff && cellSpine) {
                    isPlayEff = false;
                    spineNode.play('zhanlisaoguang', false, 1, true);
                    cellSpine.play('chongwushengji', false, 1, true);
                }
                Spine.createAsync('chongwushengji/chongwushengji', (sp: Spine) => {
                    if (!sp) {
                        return;
                    }
                    sp.name = 'sp';
                    sp.scale = 2;
                    cell.getChildByName('pet_bg').addChild(sp);

                }, cell.getChildByName('pet_bg'));
                Spine.createAsync('zhanlisaoguang/zhanlisaoguang', (sp: Spine) => {
                    if (!sp) {
                        return;
                    }
                    sp.name = 'sp'
                    ps.addChild(sp);
                }, ps);
            }

            //等级
            {
                const level_word = NodeUtils.getChildByName(cell, 'level_word').getComponent(cc.Label);
                level_word.string = 'Lv.' + pet.petLevel;
            }

            //类型属性
            {
                const icons = NodeUtils.getChildByName(cell, 'types').children;
                const words = NodeUtils.getChildByName(cell, 'type_words').children;
                for (let i = 0, len = icons.length; i < len; i++) {
                    words[i].active = icons[i].active = (i + 1) === config.petType;
                }
            }

            //位置属性
            {
                const icons = NodeUtils.getChildByName(cell, 'poss').children;
                const words = NodeUtils.getChildByName(cell, 'pos_words').children;
                for (let i = 0, len = icons.length; i < len; i++) {
                    words[i].active = icons[i].active = (i + 1) === config.position;
                }
            }

            //稀有属性
            {
                const rares = NodeUtils.getChildByName(cell, 'rares').children;
                for (let i = 0, len = rares.length; i < len; i++) {
                    rares[i].active = (i + 1) === config.rare;
                }
            }

            //进阶属性
            {
                const evolution = NodeUtils.getChildByName(cell, 'evolutions');
                const word = evolution.children[0].getComponent(cc.Label);
                const evolutionConfig = CDPetRank.getData(pet.evolutionLevel);
                if (evolutionConfig) {
                    evolution.active = true;
                    word.string = LanguageUtils.getV(evolutionConfig.name);
                }
                else {
                    evolution.active = false;
                }
            }

            //出战标志
            {
                // const flag = NodeUtils.getChildByName(cell, 'battle_flag');
                // flag.active = MyServer.sdPlayer.petManager.getFighting(pet.petId) !== 0;
            }

            //上锁标志
            {
                const btn = NodeUtils.getChildByName(cell, 'btn_lock');
                Button.removeDefaultListener(btn);
                Button.addDefaultListener(btn,
                    () => {
                        this.updateLockState(pet.petId);
                    },
                    cc.Button.Transition.COLOR
                );

                btn.children[0].active = pet.lock;
                btn.children[1].active = !pet.lock;
            }

            //参战按钮
            {
                const btn = NodeUtils.getChildByName(cell, 'guide_btn_battle');
                Button.removeDefaultListener(btn);
                Button.addDefaultListener(
                    btn,
                    () => {
                        if (pet.fightPos > 0) {
                            WndPetDetail.clickOffPos(pet.petId);
                        }
                        else {
                            this.clickOnPos(pet.petId);
                        }
                    },
                    cc.Button.Transition.COLOR
                );
                btn.children[0].active = pet.fightPos > 0;
                btn.children[1].active = pet.fightPos === 0;
            }

            //icon
            {
                const iconNode = NodeUtils.getChildByName(cell, 'pet_icon');
                Loader.loadDynamicSprite(iconNode, WndIconUtils.getPetHeadIcon(pet));
            }
            this.initSpine(cell, id);
        };

        //每页数量
        const ctrl = PageViewUtils.createCells(
            node,
            prefab,
            getCellTypeID,
            updateCell,
            {
                pageRowCount: 1,
                pageColCount: 1
            }
        );

        //更新总量
        ctrl.resetCapacity(idList.length);

        const pv = node.getComponentInChildren(cc.PageView);
        const petIdx = idList.indexOf(this.petInitID);

        //滚动到指定页面
        if (petIdx > 0) {
            ITimer.frameOnce(3, node, () => {
                pv.scrollToPage(petIdx, 0);
            });
        }

        //自动更新底下信息
        {
            const btns = NodeUtils.getChildByName(this.prefabUINode, 'bottom_btns').children;
            let eventList = [E_RedEvent.RedPoint_Pet_levelUp_Update, E_RedEvent.RedPoint_Pet_Equip_Update,
            E_RedEvent.RedPoint_Pet_Evolution_Update, E_RedEvent.RedPoint_Pet_Wake_Update];
            let lastIdx = -1;
            this.updatePetId(this.petInitID);
            ITimer.frameLoop(1, node, () => {
                const idx = pv.getCurrentPageIndex();
                if (idx !== lastIdx) {
                    for (let i = 0; i < eventList.length; ++i) {
                        RedSpot.addRedPoint(btns[i], [eventList[i]], RED_TYPE.common, null, idList[idx]);
                    }
                    this.updatePetId(idList[idx]);
                    lastIdx = idx;
                }
            });
        }

        //事件监听
        {
            IAsync.on(Pet.TOTAL_EVENT_ID, node, (petId: number, a, b) => {
                const cell = ctrl.getCell(1, petId);
                if (cell) {
                    updateCell(1, petId, cell);
                }
            });
            IAsync.on(Pet.EVENT_ID, node, (a, b, c) => {
                if (a == E_Pet.PET_LEVEL) {
                    isPlayEff = true;
                }
            });
        }
    }


    /**
     * 更改锁定状态
     * @param petId 
     */
    protected updateLockState(petId: number): void {
        const pet = MyServer.sdPlayer.petManager.getPet(petId);
        if (!pet) {
            SuspendTip.add('找不到宠物信息' + petId);
            return;
        }
        IAsync.on(Proto.reqPetLock(petId, !pet.lock), this, (code: number, id: number, lock: boolean) => {
            if (0 === code) {
                SuspendTip.add((lock ? '加锁' : '解锁') + '成功');
            }
            return true;
        });
    }


    /**更新页面信息 */
    protected updatePetId(petId: number): void {
        this.pageSelectedPetId = petId;
        this.selectPage(this.pageSelectedIndex);

    }


    /**
     * 更新页面信息
     * @param index 
     * @param force 
     */
    protected selectPage(index: E_PageIndex, force = false): void {
        this.resetSkills();
        if (!force
            && this.pageSelectedIndex === index
            && this.infoPetIds[index] === this.pageSelectedPetId
            && this.infoPages[index]) {
            this.resetPageActive();
            return;
        }

        if (index < 0 || index >= E_PageIndex.EnumCount) {
            return;
        }

        //记录数据
        this.pageSelectedIndex = index;
        this.infoPetIds[index] = this.pageSelectedPetId;
        Loader.setLocalStorage(WndPetDetail.detailSelectedPageIndex + '_' + MyServer.sdPlayer.playerId, index + '');

        //释放旧界面
        const oldLayer = this.infoPages[index];
        // if (oldLayer) {
        //     oldLayer.destroy();
        // }

        const cb = () => {
            if (oldLayer) {
                oldLayer.destroy();
            }
            this.resetPageActive();
        };
        let layer: cc.Node = null;

        //创建新的
        switch (index) {
            case E_PageIndex.Attribute:
                layer = new PetAttributeLayer(this.pageSelectedPetId, cb);
                break;

            case E_PageIndex.Equip:
                layer = new PetEquipmentLayer(this.pageSelectedPetId, cb);
                break;

            case E_PageIndex.Evolution:
                layer = new PetEvolutionLayer(this.pageSelectedPetId, cb);
                break;

            case E_PageIndex.Wake:
                layer = new PetWakeLayer(this.pageSelectedPetId, cb);
                break;

            default:
                break;
        }

        this.infoPages[index] = layer;

        //添加到显示
        const bg = NodeUtils.getChildByName(this.prefabUINode, 'down_bg');
        layer.zIndex = 2 + index;
        bg.addChild(layer);
    }


    /**
     * 重置可见性
     */
    protected resetPageActive(): void {
        const index = this.pageSelectedIndex;
        for (let i = 0; i < E_PageIndex.EnumCount; i++) {
            if (this.infoPages[i]) {
                this.infoPages[i].active = i === index;
            }
        }
    }


    /**
     * 重置技能显示
     */
    protected resetSkills(): void {
        const bg = NodeUtils.getChildByName(this.prefabUINode, 'down_bg');
        const skills = NodeUtils.getChildByName(bg, 'skills');
        const btnPrefab = NodeUtils.getChildByName(bg, 'skill_btn_cell');
        const chs = skills.children;

        btnPrefab.active = false;

        for (let i = chs.length; i < 5; i++) {
            const newBtn = NodeUtils.instantiate(btnPrefab);
            skills.addChild(newBtn);
        }

        const pet = MyServer.sdPlayer.petManager.getPet(this.pageSelectedPetId);
        if (!pet) {
            for (let i = 0; i < 5; i++) {
                chs[i].active = false;
            }
            return;
        }

        const config = CDPet.getData(pet.configId);
        const wakeLv4 = CDPetGlobal.getData(E_PetGlobal.Skill4AwakeLevel).value;
        const wakeLv5 = CDPetGlobal.getData(E_PetGlobal.Skill5AwakeLevel).value;


        const initSkillBtn = (btn: cc.Node, skillId: number) => {
            let word = NodeUtils.getChildByName(btn, 'word');
            let openIcon = NodeUtils.getChildByName(btn, 'open');
            Loader.loadDynamicSprite(openIcon, WndIconUtils.getSkillIconUrl(skillId));
            let skillConfig = CDSkill.getData(skillId);
            word.getComponent(cc.Label).string = LanguageUtils.getV(skillConfig.name);
            Button.addDefaultListener(btn, () => {
                WndskillDetail.open(btn, skillConfig, skillDesType.pet, pet);
            });
        };

        for (let i = 0; i < 5; i++) {
            const btn = chs[i];
            btn.active = true;

            Button.removeDefaultListener(btn);

            const bchs = btn.children;
            let idx = 1;

            switch (i) {
                case 0:
                    {
                        if (config.nomarlSkill > 0) {
                            idx = 0;
                            initSkillBtn(btn, config.nomarlSkill);
                        }
                        else {
                            Button.addDefaultListener(btn, () => {
                                SuspendTip.add('宠物未配置主动技能');
                            });
                        }
                    }
                    break;

                case 1:
                    {
                        if (config.passiveSkill.length > 0 && config.passiveSkill[0] > 0) {
                            idx = 0;
                            initSkillBtn(btn, config.passiveSkill[0]);
                        }
                        else {
                            Button.addDefaultListener(btn, () => {
                                SuspendTip.add('宠物未配置被动技能');
                            });
                        }
                    }
                    break;

                case 2:
                    {
                        if (config.passiveSkill.length > 1 && config.passiveSkill[1] > 0) {
                            idx = 0;
                            initSkillBtn(btn, config.passiveSkill[1]);
                        }
                        else {
                            Button.addDefaultListener(btn, () => {
                                SuspendTip.add('宠物未配置被动技能');
                            });
                        }
                    }
                    break;

                case 3:
                case 4:
                    {
                        const rune = i === 3 ? pet.rune4 : pet.rune5;
                        const lv = i === 3 ? wakeLv4 : wakeLv5;
                        if (pet.wakeLevel >= lv) {
                            if (rune > 0) {
                                idx = 0;
                                initSkillBtn(btn, rune);
                            }
                            else {
                                idx = 2;
                                Button.addDefaultListener(btn, () => {
                                    WndRune.open(rune);
                                });
                            }
                        }
                        else {
                            Button.addDefaultListener(btn, () => {
                                SuspendTip.add('宠物觉醒达到' + lv + '级解锁');
                            });
                        }
                    }
                    break;

                default:
                    break;
            }

            for (let i = 0; i < bchs.length; i++) {
                bchs[i].active = i === idx;
            }
        }
    }


    /**
     * 出战
     * @param petId 
     */
    protected clickOnPos(petId: number): void {
        IAsync.on(Proto.reqPetOnPos(petId, 0), this, (code: number, _, pos: number) => {
            if (code === 0 && pos > 0) {
                SuspendTip.add('宠物出战成功');
            }
            if (1 === code) {
                SuspendTip.add('没有空闲的阵位');
            }
            return true;
        });
    }

    /**
    * 下阵
    * @param petId 
    */
    public static clickOffPos(petId: number): void {
        IAsync.on(Proto.reqPetOffPos(petId), this, (code: number, _, pos: number) => {
            if (code === 0 && pos === 0) {
                SuspendTip.add('宠物下阵成功');
            }
            return true;
        });
    }


    //-------------------------------------
    /**选中的页面 */
    protected static detailSelectedPageIndex = 0;
}