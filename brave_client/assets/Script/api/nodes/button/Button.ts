import { E_Consts } from "../../../consts/Consts";
import { AudioMgr } from "../../audio/AudioMgr";
import { ApiUtils } from "../../utils/ApiUtils";
import { Pool } from "../../utils/Pool";
import { MyImage } from "../MyImage";
import { Spine } from "../Spine";

/**按钮点击响应信息 */
class Listener {
    /**对象 */
    public caller: any;
    /**响应 */
    public click: Function;
    /**参数 */
    public args: any;

    /**在缓存池中 */
    private inPool = false;

    /**释放 */
    destroy(): void {
        this.caller = undefined;
        this.click = undefined;
        this.args = undefined;
        if (!this.inPool) {
            this.inPool = true;
            Pool.recoverByClass(this);
        }
    }

    /**获取一个信息 */
    public static create(): Listener {
        const info: Listener = Pool.createByClass(Listener);
        info.inPool = false;
        return info;
    }
}

/**按钮点击响应信息 */
class ListenerList {
    /**点击信息 */
    public list: Listener[] = [];
    /**在缓存池中 */
    private inPool = false;

    /**释放 */
    public destroy(): void {
        while (this.list.length > 0) {
            this.list.pop().destroy();
        }
        if (!this.inPool) {
            this.inPool = true;
            ListenerList.POOL.push(this);
        }
    }

    /**缓存池 */
    private static POOL: ListenerList[] = [];

    /**获取一个信息列表 */
    public static getUnUse(): ListenerList {
        const list = this.POOL.length > 0 ? this.POOL.pop() : (new ListenerList());
        list.inPool = false;
        return list;
    }
}

/**触摸回调类型 */
export type BtnCb = (event?: cc.Event.EventTouch) => void;
/**添加完的默认名字 */
const DEF_CBS_FLAG = '~def_button_listen_added~';

/**按钮 */
export abstract class Button extends MyImage {
    /**点击信息列表 */
    protected clickEventList: ListenerList;
    /**按下时在己方身上 */
    protected btnTouchMySelf = false;
    /**事件id */
    protected btnTouchEventId = 0;

    constructor(url?: string) {
        super(url);
        this.clickEventList = ListenerList.getUnUse();
        this.initTouchListener();

        const btn = this.addComponent(cc.Button);
        btn.target = this;
        btn.enableAutoGrayEffect = true;
        btn.transition = cc.Button.Transition.NONE;
    }

    public destroy(): boolean {
        if (this.clickEventList) {
            this.clickEventList.destroy();
            this.clickEventList = undefined;
        }
        return super.destroy();
    }

    /**获取系统按键接口 */
    public get sysButton() {
        return this.getComponent(cc.Button);
    }

    /**点击事件 */
    private onClickEvent(): void {
        if (this.destroyed) {
            return;
        }
        const list = this.clickEventList.list;
        for (let i = 0; i < list.length; i++) {
            const info = list[i];
            info.click.call(info.caller, info.args);
        }
    }

    /**
     * 初始化按键监听
     */
    protected initTouchListener(): void {
        this.on(cc.Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.on(cc.Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
        this.on(cc.Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
    }

    /**按下 */
    protected onTouchStart(event: cc.Event.EventTouch): void {
        this.btnTouchMySelf = true;
        this.btnTouchEventId = event.getID();
    }

    /**松开 */
    protected onTouchEnd(event: cc.Event.EventTouch): void {
        if (this.btnTouchMySelf
            && this.btnTouchEventId === event.getID()) {
            this.btnTouchMySelf = false;
            this.onClickEvent();
        }
    }

    /**放弃 */
    protected onTouchCancel(event: cc.Event.EventTouch): void {
        if (this.btnTouchMySelf
            && this.btnTouchEventId === event.getID()) {
            this.btnTouchMySelf = false;
        }
    }

    /**移动 */
    protected onTouchMove(event: cc.Event.EventTouch): void {

    }

    /**
     * 添加点击响应函数
     * @param caller 
     * @param onClick 
     * @param args 
     */
    public addClickEvent(caller: any, onClick: Function, args?: any): void {
        if (this.destroyed || !onClick) {
            return;
        }

        //添加响应
        let isIn = false;
        const list = this.clickEventList.list;

        //去重
        for (let i = list.length - 1; i >= 0; i--) {
            const info = list[i];
            if (info.caller === caller
                && info.click === onclick
                && info.args === args) {
                isIn = true;
                break;
            }
        }

        //保存参数
        if (!isIn) {
            const info = Listener.create();
            info.caller = caller;
            info.click = onClick;
            info.args = args;
            list.push(info);
        }
    }

    /**
     * 移除点击响应函数
     * @param caller 
     * @param args 
     */
    public removeClickEvent(caller: any, args?: any): void {
        const btn = this.addComponent(cc.Button);
        const events = btn.clickEvents;
        if (!events) {
            return;
        }

        const list = this.clickEventList.list;
        for (let i = list.length - 1; i >= 0; i--) {
            const info = list[i];
            if (info.caller === caller
                && (onclick || info.click === onclick)
                && (!args || info.args === args)) {
                list.splice(i, 1);
                break;
            }
        }
    }


    //--------------------------------------


    /**
     * 通用点击回调
     * @param node 
     * @param click 
     * @param transition 
     * @param start 
     * @param move 
     * @param end 
     * @param cancel 
     */
    public static addDefaultListener(
        node: cc.Node,
        click?: BtnCb,
        transition = cc.Button.Transition.SCALE,
        start?: BtnCb,
        move?: BtnCb,
        end?: BtnCb,
        cancel = end
    ): void {

        if (!node) {
            return;
        }

        this.removeDefaultListener(node);       //现在先统一这边处理，不然应该是各自自己释放

        this.addListenerByName(node, 'start', start);
        this.addListenerByName(node, 'move', move);
        this.addListenerByName(node, 'end', end);
        this.addListenerByName(node, 'cancel', cancel);
        this.addListenerByName(node, 'click', click);

        if (!node[DEF_CBS_FLAG]) {
            node.on(cc.Node.EventType.TOUCH_START, this.startListen, node);
            node.on(cc.Node.EventType.TOUCH_END, this.endListen, node);
            node.on(cc.Node.EventType.TOUCH_CANCEL, this.cancelListen, node);
            node.on(cc.Node.EventType.TOUCH_MOVE, this.moveListen, node);
            node[DEF_CBS_FLAG] = true;
        }

        //默认缩放
        let isAdd = false;
        let btn = node.getComponent(cc.Button);
        if (!btn) {
            btn = node.addComponent(cc.Button);
            isAdd = true;
        }
        btn.enabled = true;
        if (btn.transition !== transition && isAdd) {
            btn.transition = transition;
            if (transition === cc.Button.Transition.SCALE) {
                btn.zoomScale = 1.12;
            }
        }
    }


    /**
     * 移除默认监听
     * @param node 
     */
    public static removeDefaultListener(node: cc.Node): void {
        if (!node) {
            return;
        }
        const btn = node.getComponent(cc.Button);
        if (btn) {
            btn.enabled = false;
        }

        this.removeListenerByName(node, 'start');
        this.removeListenerByName(node, 'move');
        this.removeListenerByName(node, 'end');
        this.removeListenerByName(node, 'cancel');
        this.removeListenerByName(node, 'click');

        node[DEF_CBS_FLAG] = false;

        node.off(cc.Node.EventType.TOUCH_START, this.startListen, node);
        node.off(cc.Node.EventType.TOUCH_END, this.endListen, node);
        node.off(cc.Node.EventType.TOUCH_CANCEL, this.cancelListen, node);
        node.off(cc.Node.EventType.TOUCH_MOVE, this.moveListen, node);
    }


    /**
     * 按下监听
     * @param e 
     */
    private static startListen(e: cc.Event.EventTouch): void {
        const en = Button.getEnterDefName();
        const node: cc.Node = e.currentTarget;
        if (!node) {
            return;
        }

        node[en] = true;
        Button.callListener(node, 'start', e);
        Spine.createAsync('dianji/dianji', (sp: Spine) => {
            if (!sp) {
                return;
            }
            //获取当前点击的全局坐标
            let temp = e.getLocation();
            //获取当前点击的局部坐标
            let tempClick = node.convertToNodeSpaceAR(temp);
            sp.scale = 0.4;
            sp.zIndex = 1000;
            node.addChild(sp);
            sp.setPosition(tempClick.x, tempClick.y);
            sp.play('dihuo', false);
            sp.onceAutoHold(null, null, true);
        }, node);
    }


    /**
     * 移动监听
     * @param e 
     */
    private static moveListen(e: cc.Event.EventTouch): void {
        const en = Button.getEnterDefName();
        const node: cc.Node = e.currentTarget;
        if (!node) {
            return;
        }
        if (node[en]) {
            Button.callListener(node, 'move', e);
        }
    }


    /**
     * 松开监听
     * @param e 
     */
    private static endListen(e: cc.Event.EventTouch): void {
        let isPlayDianji = Button.isPlayKeybordMusic(e.target);
        if (isPlayDianji) {
            AudioMgr.play('equip_dianji', null, false, E_Consts.EFFGROUP);
        }
        const en = Button.getEnterDefName();
        const node: cc.Node = e.currentTarget;
        if (!node) {
            return;
        }

        node[en] = false;
        Button.callListener(node, 'end', e);

        if (!ApiUtils.isDestroyed(node)) {
            Button.callListener(node, 'click', e);
        }
    }

    /**是否播放按键音 */
    private static isPlayKeybordMusic(node: cc.Node) {
        //主界面底部按钮
        if (node.name.indexOf('guide_battle_') >= 0 && node.parent.name === 'bottom') {
            AudioMgr.play('UI_page_change', null, false, E_Consts.EFFGROUP);
            return false;
        }
        //主界面侧边按钮
        let mainBtnName = [
            'btn_world_map', 'btn_world_task', 'btn_world_shop',
            'btn_world_mail', 'btn_world_sign', 'btn_world_turntable',
            'btn_world_newRecruits'
        ]
        for (let i = 0; i < mainBtnName.length; ++i) {
            if (node.name == mainBtnName[i]) {
                AudioMgr.play('main_tap', null, false, E_Consts.EFFGROUP);
                return false;
            }
        }
        return true;
    }


    /**
    * 取消监听
    * @param e 
    */
    private static cancelListen(e: cc.Event.EventTouch): void {
        const en = Button.getEnterDefName();
        const node: cc.Node = e.currentTarget;
        if (!node) {
            return;
        }

        node[en] = false;
        Button.callListener(node, 'cancel', e);
    }


    /**
     * 获取默认回调名
     * @param name 
     * @returns 
     */
    private static getCallbackListDefName(name: string): string {
        const fn = 'mytx_event_' + name + '_cbs';
        return fn;
    }


    /**
     * 获取默认标记
     * @returns 
     */
    private static getEnterDefName(): string {
        const fn = 'mytx_event_touch_enter';
        return fn;
    }


    /**
     * 添加监听
     * @param node 
     * @param name 
     * @param cb 
     */
    private static addListenerByName(node: cc.Node, name: string, cb: Function): void {
        if (!cb) {
            return;
        }

        const fn = Button.getCallbackListDefName(name);
        const list = node[fn];

        if (list) {
            if (list instanceof Array) {
                if (list.indexOf(cb) === -1) {
                    list.push(cb);
                }
            }
            else if (list !== cb) {
                node[fn] = [list, cb];
            }
        }
        else {
            node[fn] = cb;
        }
    }


    /**
     * 移除监听
     * @param node 
     * @param name 
     */
    private static removeListenerByName(node: cc.Node, name: string): void {
        const fn = Button.getCallbackListDefName(name);
        const list = node[fn];
        if (list) {
            if (list instanceof Array) {
                list.length = 0;
            }
            else {
                node[fn] = null;
            }
        }
    }


    /**
     * 回调
     * @param node 
     * @param name 
     * @param e 
     */
    private static callListener(node: cc.Node, name: string, e: cc.Event.EventTouch): void {
        const fn = Button.getCallbackListDefName(name);
        const list = node[fn];
        if (!list) {
            return;
        }

        if (list instanceof Array) {
            for (let i = 0; i < list.length; i++) {
                list[i](e);
            }
        }
        else {
            list(e);
        }
    }
}