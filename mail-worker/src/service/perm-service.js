import orm from '../entity/orm';
import perm from '../entity/perm';
import { eq, ne, and, asc } from 'drizzle-orm';
import rolePerm from '../entity/role-perm';
import user from '../entity/user';
import role from '../entity/role';
import { permConst } from '../const/entity-const';
import { t } from '../i18n/i18n'

async function ensureFeaturePermission(db, { name, label, key, sort }) {
	const current = await db.prepare(
		'SELECT perm_id FROM perm WHERE perm_key = ?'
	).bind(key).first();
	if (current) return;
	await db.batch([
		db.prepare(
			"INSERT INTO perm (name, perm_key, pid, type, sort) " +
			"SELECT ?, NULL, 0, 1, ? WHERE NOT EXISTS (SELECT 1 FROM perm WHERE name = ? AND pid = 0)"
		).bind(name, sort, name),
		db.prepare(
			"INSERT INTO perm (name, perm_key, pid, type, sort) " +
			"SELECT ?, ?, perm_id, 2, 0 FROM perm WHERE name = ? AND pid = 0 " +
			"AND NOT EXISTS (SELECT 1 FROM perm WHERE perm_key = ?) ORDER BY perm_id LIMIT 1"
		).bind(label, key, name, key),
	]);
}

const permService = {
	async ensureDelegatedFeaturePermissions(c) {
		await ensureFeaturePermission(c.env.db, {
			name: '短信接码', label: '短信接码查看', key: 'sms:query', sort: 7,
		});
		await ensureFeaturePermission(c.env.db, {
			name: '虚拟卡', label: '虚拟卡查看', key: 'virtual-card:query', sort: 8,
		});
	},

	async tree(c) {
		const pList = await orm(c).select().from(perm).where(eq(perm.pid, 0)).orderBy(asc(perm.sort)).all();
		const cList = await orm(c).select().from(perm).where(ne(perm.pid, 0)).orderBy(asc(perm.sort)).all();

		cList.forEach(cItem => {
			cItem.name = t('perms.' + cItem.name)
		})

		pList.forEach(pItem => {
			pItem.name = t('perms.' + pItem.name)
			pItem.children = cList.filter(cItem => cItem.pid === pItem.permId)
		})
		return pList;
	},

	async userPermKeys(c, userId) {
		const userPerms = await orm(c).select({permKey: perm.permKey}).from(user)
			.leftJoin(role, eq(role.roleId,user.type))
			.rightJoin(rolePerm, eq(rolePerm.roleId,role.roleId))
			.leftJoin(perm, eq(rolePerm.permId,perm.permId))
			.where(and(eq(user.userId,userId),eq(perm.type,permConst.type.BUTTON)))
			.all();
		return userPerms.map(perm => perm.permKey);
	}
}

export default permService
