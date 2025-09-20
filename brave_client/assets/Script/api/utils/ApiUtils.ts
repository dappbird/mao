
/**通用工具 */
export abstract class ApiUtils {
    /**发布模式 */
    public static readonly Released = false;
    /**检测敏感字 */
    public static readonly CheckSensitiveWord = true;
    /**资源路径 */
    public static readonly ResURL = '';
    /**游戏标志 */
    public static readonly GameTitle = '_brave_';
    /**打包UI版本 packer目录，版本号在前*/
    public static readonly PackerUIVersion = '';
    /**大图目录，版本号在前*/
    public static readonly BigImgVersion = '';
    /**游戏资源版本号 */
    public static readonly GameVersion = '1.0.0';
    /**游戏配置版本号 */
    public static readonly ConfigVersion = 'excel.bin';

    /**屏幕缓冲区 */
    private static screenFrameNode: cc.Node;
    /**屏幕缓存图 */
    private static screenTex2d: cc.RenderTexture;


    /**
     * 获取指定深度的摄像头
     * @param depth 
     */
    public static getCamera(depth = -1, all = true): cc.Camera {
        const cameraList = cc.Camera.cameras;
        for (let i = 0; i < cameraList.length; i++) {
            if (depth === cameraList[i].depth) {
                return cameraList[i];
            }
        }
        if (all) {
            const canvas = cc.Canvas.instance.node;
            const cs = canvas.getComponentsInChildren(cc.Camera);
            for (let i = 0; i < cs.length; i++) {
                if (depth === cs[i].depth) {
                    return cs[i];
                }
            }
        }
        return null;
    }


    /**获取屏幕缓冲纹理 */
    public static getRenderTexture(): cc.RenderTexture {
        return this.screenTex2d;
    }

    /**使用屏幕缓冲层 */
    public static useScreenBuffer(use = true): void {
        const canvas = cc.Canvas.instance.node;
        const mainCamera = canvas.getChildByName('main_camera');
        const gameCamera = canvas.getChildByName('game_camera');

        if (!use) {
            gameCamera.active = false;
            mainCamera.getComponent(cc.Camera).targetTexture = null;
            if (this.screenFrameNode) {
                this.screenFrameNode.active = false;
            }
            return;
        }

        gameCamera.active = true;

        if (this.screenFrameNode) {
            this.screenFrameNode.active = true;
            mainCamera.getComponent(cc.Camera).targetTexture = this.screenTex2d;
            return;
        }

        const sw = cc.visibleRect.width;
        const sh = cc.visibleRect.height;
        const t2d = this.screenTex2d = new cc.RenderTexture();
        t2d.initWithSize(sw, sh);
        mainCamera.getComponent(cc.Camera).targetTexture = t2d;

        const screenNode = this.screenFrameNode = new cc.Node();
        screenNode.groupIndex = 1;
        screenNode.zIndex = 2;
        screenNode.x = t2d.width / 2;
        screenNode.y = t2d.height / 2;
        screenNode.scaleY = -1;
        cc.Canvas.instance.node.parent.addChild(screenNode);

        const sprite = screenNode.addComponent(cc.Sprite);
        sprite.spriteFrame = new cc.SpriteFrame(t2d);
        sprite.srcBlendFactor = cc.macro.BlendFactor.ONE;
        sprite.dstBlendFactor = cc.macro.BlendFactor.ZERO;

        //TODO 场景大小变化后需要更新纹理大小
    }


    /**颜色 */
    public static rgba(color: number): cc.Color {
        const b = color & 0xff;
        const g = (color >> 8) & 0xff;
        const r = (color >> 16) & 0xff;
        let a = (color >> 24) & 0xff;
        if (a === 0) {
            a = 255;
        }
        return cc.color(r, g, b, a);
    }

    /**回调对象是否已释放 */
    public static isDestroyed(target: any): boolean {
        if (target) {
            if (target.destroyed || !cc.isValid(target, true)) {
                return true;
            }
            return false;
        }
        return true;
    }

    /**唯一性自增ID */
    private static TARGET_GLOBAL_ID = 1;

    /**获取一个全局唯一ID。*/
    public static getGID(): number {
        return this.TARGET_GLOBAL_ID++;
    }

    /**
     * 获取对象句柄ID
     * @param target 对象
     * @param create 不存在时创建
     */
    public static getCallerHandlerId(target: any, create = true): number {
        if (!target) {
            return 0;
        }
        let gid = target.$_GID;
        if (gid) {
            return gid;
        }
        if (create) {
            gid = target.$_GID = this.getGID();
        }
        return gid ? gid : 0;
    }

    /**函数自增ID */
    private static METHOD_ID = 1;

    /**获取一个全局唯一ID。*/
    private static getMID(): number {
        return this.METHOD_ID++;
    }

    /**
     * 获取函数ID
     * @param method 
     * @param create 
     */
    public static getMethodHandlerId(method: Function, create = true): number {
        if (!method) {
            return 0;
        }
        let tid = (method as any).$_TID;
        if (tid) {
            return tid;
        }
        if (create) {
            tid = (method as any).$_TID = this.getMID() * 1000000;
        }
        return tid ? tid : 0;
    }

    /**
     * 转换坐标系(上下颠倒或者左右颠倒)
     * @param node 
     * @param width < 0 时忽略
     * @param height < 0 时忽略
     */
    public static transformCoordinate(node: cc.Node | cc.Node[], width?: number, height?: number): void {
        if (!width) {
            if (node instanceof cc.Node) {
                width = node.width;
            }
            else {
                width = 0;
            }
        }
        if (!height) {
            if (node instanceof cc.Node) {
                height = node.height;
            }
            else {
                height = 0;
            }
        }
        if (node instanceof cc.Node) {
            node = node.children as cc.Node[];
        }

        const len = node.length;
        if (width > 0) {
            width /= 2;
            for (let i = 0; i < len; i++) {
                node[i].x -= width;
            }
        }
        if (height > 0) {
            height /= 2;
            for (let i = 0; i < len; i++) {
                node[i].y = height - node[i].y;
            }
        }
    }
}