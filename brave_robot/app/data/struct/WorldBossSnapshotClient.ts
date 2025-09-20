import { Byte } from '../../api/io/Byte';
import { PlayerSnapshot } from './PlayerSnapshot';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**世界boss-排行榜用属性枚举*/
export const enum E_WorldBossSnapshotClient {
	/**玩家*/
	PLAYER = 0,
	/**今日历史最大伤害*/
	MAX_SCORE = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**世界boss-排行榜用*/
export class WorldBossSnapshotClient {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_WORLD_BOSS_SNAPSHOT_CLIENT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_WORLD_BOSS_SNAPSHOT_CLIENT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: WorldBossSnapshotClient[] = [];

	/**创建入口*/
	public static create(json?: string): WorldBossSnapshotClient {
		const c = this.POOL.pop() || new WorldBossSnapshotClient();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**玩家*/
	protected _player: PlayerSnapshot = null;
	/**今日历史最大伤害 (long)*/
	protected _maxScore: number;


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
		if (WorldBossSnapshotClient.POOL.indexOf(this) === -1) {
			WorldBossSnapshotClient.POOL.push(this);
		}
	}

	/**玩家*/
	public get player() {
		return this._player;
	}


	/**今日历史最大伤害*/
	public get maxScore() {
		return this._maxScore;
	}


	/**今日历史最大伤害*/
	public set maxScore(v: number) {
		this._maxScore = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_WorldBossSnapshotClient): any {
		switch (k) {
			case E_WorldBossSnapshotClient.PLAYER: return this._player;
			case E_WorldBossSnapshotClient.MAX_SCORE: return this._maxScore;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_WorldBossSnapshotClient, v: any): void {
		switch (k) {
			case E_WorldBossSnapshotClient.PLAYER: this._player = v; break;
			case E_WorldBossSnapshotClient.MAX_SCORE: this._maxScore = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//玩家
		if (this._player) {
			this._player.destroy();
			this._player = null;
		}
		if (!fromDestroy) {
			this._player = PlayerSnapshot.create();
		}
		//今日历史最大伤害
		this._maxScore = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._player) {
			json.player = this._player.stringify(false);
		}
		if (this._maxScore) {
			json.maxScore = this._maxScore;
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
		if (json.player) {
			this._player.destroy();
			this._player = PlayerSnapshot.create(json.player);
		}
		if (json.maxScore) {
			this._maxScore = json.maxScore;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		this._player.toBytes(byte);
		byte.writeLongNumber(this._maxScore);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._player.fromBytes(byte);
		this._maxScore = byte.readLongNumber();
		return this;
	}


	/**克隆*/
	public clone(): WorldBossSnapshotClient {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = WorldBossSnapshotClient.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = WorldBossSnapshotClient.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//玩家
			if (idx === E_WorldBossSnapshotClient.PLAYER) {
				const fui: string = us[i + 1];
				if (this._player) {
					this._player.processUpdate(fui);
				}
				else {
					console.error('WorldBossSnapshotClient player is null when update.');
				}
				IAsync.dispatch(eventID, idx);
				i += 2;
				continue;
			}
			//今日历史最大伤害
			if (idx === E_WorldBossSnapshotClient.MAX_SCORE) {
				const oldv = this._maxScore;
				this._maxScore = us[i + 1];
				IAsync.dispatch(eventID, idx, this._maxScore, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in WorldBossSnapshotClient with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: WorldBossSnapshotClient): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		//玩家
		{
			const ui = this._player.getCompareInfo(other._player);
			if (ui && ui.length > 0) {
				updates.push(E_WorldBossSnapshotClient.PLAYER, ui);
			}
		}
		if (this._maxScore !== other._maxScore) {
			updates.push(E_WorldBossSnapshotClient.MAX_SCORE, this._maxScore);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(WorldBossSnapshotClient.TOTAL_EVENT_ID, this.getV(0));
	}

}
