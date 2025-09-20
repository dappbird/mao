import { Byte } from '../../api/io/Byte';
import { SysWorldBoss } from './SysWorldBoss';
import { SysArena } from './SysArena';



/**-系统玩家属性枚举*/
export const enum E_SystemPlayer {
	/**更新计数*/
	UPDATE_COUNT,
	/**世界boss*/
	WORLD_BOSS,
	/**竞技场*/
	ARENA,
	/**开服时间*/
	SERVER_CREATE_TIME,
	/**服务器id*/
	SERVER_ID,
	/**服务器名*/
	SERVER_NAME,
	/**枚举数量*/
	EnumCount
}


/**-系统玩家*/
export class SystemPlayer {
	/**缓存池*/
	private static POOL: SystemPlayer[] = [];

	/**创建入口*/
	public static create(json?: string): SystemPlayer {
		const c = this.POOL.pop() || new SystemPlayer();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**更新计数 (uint32)*/
	protected _updateCount: number;
	/**世界boss*/
	protected _worldBoss: SysWorldBoss = null;
	/**竞技场*/
	protected _arena: SysArena = null;
	/**开服时间 (long)*/
	protected _serverCreateTime: number;
	/**服务器id (uint16)*/
	protected _serverId: number;
	/**服务器名*/
	protected _serverName: string;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (SystemPlayer.POOL.indexOf(this) === -1) {
			SystemPlayer.POOL.push(this);
		}
	}

	/**更新计数*/
	public get updateCount() {
		return this._updateCount;
	}


	/**更新计数*/
	public set updateCount(v: number) {
		this._updateCount = v;
	}


	/**世界boss*/
	public get worldBoss() {
		return this._worldBoss;
	}


	/**竞技场*/
	public get arena() {
		return this._arena;
	}


	/**开服时间*/
	public get serverCreateTime() {
		return this._serverCreateTime;
	}


	/**开服时间*/
	public set serverCreateTime(v: number) {
		this._serverCreateTime = v;
	}


	/**服务器id*/
	public get serverId() {
		return this._serverId;
	}


	/**服务器id*/
	public set serverId(v: number) {
		this._serverId = v;
	}


	/**服务器名*/
	public get serverName() {
		return this._serverName;
	}


	/**服务器名*/
	public set serverName(v: string) {
		this._serverName = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_SystemPlayer): any {
		switch (k) {
			case E_SystemPlayer.UPDATE_COUNT: return this._updateCount;
			case E_SystemPlayer.WORLD_BOSS: return this._worldBoss;
			case E_SystemPlayer.ARENA: return this._arena;
			case E_SystemPlayer.SERVER_CREATE_TIME: return this._serverCreateTime;
			case E_SystemPlayer.SERVER_ID: return this._serverId;
			case E_SystemPlayer.SERVER_NAME: return this._serverName;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_SystemPlayer, v: any): void {
		switch (k) {
			case E_SystemPlayer.UPDATE_COUNT: this._updateCount = v; break;
			case E_SystemPlayer.WORLD_BOSS: this._worldBoss = v; break;
			case E_SystemPlayer.ARENA: this._arena = v; break;
			case E_SystemPlayer.SERVER_CREATE_TIME: this._serverCreateTime = v; break;
			case E_SystemPlayer.SERVER_ID: this._serverId = v; break;
			case E_SystemPlayer.SERVER_NAME: this._serverName = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//更新计数
		this._updateCount = 0;
		//世界boss
		if (this._worldBoss) {
			this._worldBoss.destroy();
			this._worldBoss = null;
		}
		if (!fromDestroy) {
			this._worldBoss = SysWorldBoss.create();
		}
		//竞技场
		if (this._arena) {
			this._arena.destroy();
			this._arena = null;
		}
		if (!fromDestroy) {
			this._arena = SysArena.create();
		}
		//开服时间
		this._serverCreateTime = 0;
		//服务器id
		this._serverId = 0;
		//服务器名
		this._serverName = '';
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._updateCount) {
			json.updateCount = this._updateCount;
		}
		if (this._worldBoss) {
			json.worldBoss = this._worldBoss.stringify(false);
		}
		if (this._arena) {
			json.arena = this._arena.stringify(false);
		}
		if (this._serverCreateTime) {
			json.serverCreateTime = this._serverCreateTime;
		}
		if (this._serverId) {
			json.serverId = this._serverId;
		}
		if (this._serverName) {
			json.serverName = this._serverName;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.updateCount) {
			this._updateCount = json.updateCount;
		}
		if (json.worldBoss) {
			this._worldBoss.destroy();
			this._worldBoss = SysWorldBoss.create(json.worldBoss);
		}
		if (json.arena) {
			this._arena.destroy();
			this._arena = SysArena.create(json.arena);
		}
		if (json.serverCreateTime) {
			this._serverCreateTime = json.serverCreateTime;
		}
		if (json.serverId) {
			this._serverId = json.serverId;
		}
		if (json.serverName) {
			this._serverName = json.serverName;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint32(this._updateCount);
		this._worldBoss.toBytes(byte);
		this._arena.toBytes(byte);
		byte.writeLongNumber(this._serverCreateTime);
		byte.writeUint16(this._serverId);
		byte.writeString(this._serverName);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._updateCount = byte.readUint32();
		this._worldBoss.fromBytes(byte);
		this._arena.fromBytes(byte);
		this._serverCreateTime = byte.readLongNumber();
		this._serverId = byte.readUint16();
		this._serverName = byte.readString();
		return this;
	}


	/**克隆*/
	public clone(): SystemPlayer {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = SystemPlayer.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: SystemPlayer): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
