import { organizationTypes } from '../../shared/organization-types.mjs';
import { linkLabels } from './profile-links.mjs';
import { organizationUrl, profileLabels, profileLogo } from './organization-profile.mjs';

export const organizationLabels = {
  en: {
    title: 'Organizations', create: 'Create organization', name: 'Organization name', rename: 'Rename',
    invitations: 'Invitations', from: 'Invited by', expires: 'Expires', accept: 'Accept', decline: 'Decline',
    members: 'Members', owner: 'Owner', admin: 'Admin', member: 'Member', you: 'you',
    invite: 'Invite a member', email: 'Account email', pending: 'Pending invitations', cancel: 'Cancel invitation',
    inbox: 'Invitations appear here for the verified address for seven days. No email is sent. Let the person know directly.',
    visibility: 'Members can see each other’s display names, usernames and roles.',
    change: 'Change role', save: 'Save', remove: 'Remove', leave: 'Leave organization',
    last: 'To leave, make another member an owner first.', manage: 'Organization settings',
    removeGroup: 'Delete organization', confirm: 'Permanently delete this organization, its memberships and invitations.',
    invalid: 'Could not save this change. Check the details, invitation and your current permissions.',
  },
  it: {
    title: 'Organizzazioni', create: 'Crea organizzazione', name: 'Nome dell’organizzazione', rename: 'Rinomina',
    invitations: 'Inviti', from: 'Invito di', expires: 'Scadenza', accept: 'Accetta', decline: 'Rifiuta',
    members: 'Membri', owner: 'Proprietario', admin: 'Amministratore', member: 'Membro', you: 'tu',
    invite: 'Invita un membro', email: 'Email dell’account', pending: 'Inviti in attesa', cancel: 'Annulla invito',
    inbox: 'L’invito appare qui per sette giorni nell’account con l’indirizzo verificato. Non inviamo email. Avvisa direttamente la persona.',
    visibility: 'I membri possono vedere i nomi, i nomi utente e i ruoli degli altri membri.',
    change: 'Cambia ruolo', save: 'Salva', remove: 'Rimuovi', leave: 'Lascia l’organizzazione',
    last: 'Per uscire, assegna prima la proprietà a un altro membro.', manage: 'Impostazioni dell’organizzazione',
    removeGroup: 'Elimina organizzazione', confirm: 'Elimina definitivamente questa organizzazione, le adesioni e gli inviti.',
    invalid: 'Modifica non riuscita. Verifica i dati, l’invito e i tuoi permessi attuali.',
  },
  fr: {
    title: 'Organisations', create: 'Créer une organisation', name: 'Nom de l’organisation', rename: 'Renommer',
    invitations: 'Invitations', from: 'Invitation de', expires: 'Expiration', accept: 'Accepter', decline: 'Refuser',
    members: 'Membres', owner: 'Propriétaire', admin: 'Administrateur', member: 'Membre', you: 'vous',
    invite: 'Inviter un membre', email: 'Adresse e-mail du compte', pending: 'Invitations en attente', cancel: 'Annuler l’invitation',
    inbox: 'L’invitation apparaît ici pendant sept jours pour l’adresse vérifiée. Aucun e-mail ne sera envoyé. Prévenez la personne directement.',
    visibility: 'Les membres peuvent voir les noms, les noms d’utilisateur et les rôles des autres membres.',
    change: 'Modifier le rôle', save: 'Enregistrer', remove: 'Retirer', leave: 'Quitter l’organisation',
    last: 'Avant de partir, désignez un autre membre comme propriétaire.', manage: 'Paramètres de l’organisation',
    removeGroup: 'Supprimer l’organisation', confirm: 'Supprimer définitivement cette organisation, les adhésions et les invitations.',
    invalid: 'Modification impossible. Vérifiez les données, l’invitation et vos autorisations actuelles.',
  },
  es: {
    title: 'Organizaciones', create: 'Crear organización', name: 'Nombre de la organización', rename: 'Cambiar nombre',
    invitations: 'Invitaciones', from: 'Invitación de', expires: 'Caduca', accept: 'Aceptar', decline: 'Rechazar',
    members: 'Miembros', owner: 'Propietario', admin: 'Administrador', member: 'Miembro', you: 'tú',
    invite: 'Invitar a un miembro', email: 'Correo de la cuenta', pending: 'Invitaciones pendientes', cancel: 'Cancelar invitación',
    inbox: 'La invitación aparece aquí durante siete días para la dirección verificada. No se envía ningún correo. Avisa a la persona directamente.',
    visibility: 'Los miembros pueden ver los nombres, nombres de usuario y funciones de los demás miembros.',
    change: 'Cambiar función', save: 'Guardar', remove: 'Eliminar', leave: 'Salir de la organización',
    last: 'Antes de salir, asigna la propiedad a otro miembro.', manage: 'Ajustes de la organización',
    removeGroup: 'Eliminar organización', confirm: 'Eliminar definitivamente esta organización, sus miembros e invitaciones.',
    invalid: 'No se pudo guardar el cambio. Comprueba los datos, la invitación y tus permisos actuales.',
  },
};

const editorLabels = {
  en: {
    apps: 'Manage my connected apps', open: 'View public profile', username: 'Username',
    solo: 'Artists and creators can manage an organization on their own or invite others later. Content stays private until you choose to share it.',
    claim: 'Optional until publication. Saving a username reserves it permanently across personal and organization accounts. Start with a letter and use 3–24 lowercase letters, digits or underscores.',
    optional: 'Categories (optional)', kinds: 'Select one or more categories', logo: 'Logo · PNG or JPEG, up to 128 KiB · 2048 × 2048 px', remove: 'Remove current logo',
    publish: 'Publish the profile', visible: 'Publication requires a username. Anyone can see your organization name and the fields above. Clear this option and save to unpublish.',
    save: 'Save profile', verification: 'Verification', pending: 'Under review', rejected: 'Request declined', none: 'Not verified',
    proof: 'Public link confirming the organization’s identity', private: 'Your evidence link is for review only. It stays off the public profile.',
    request: 'Request verification', revoke: 'Changes to the organization’s identity or ownership can revoke verification.',
    availability: 'Publish and save the profile before requesting verification.',
  },
  it: {
    apps: 'Gestisci le mie app collegate', open: 'Vedi profilo pubblico', username: 'Nome utente',
    solo: 'Artisti e creator possono gestire la propria organizzazione in autonomia e invitare altre persone in seguito. I contenuti restano privati finché non scegli di condividerli.',
    claim: 'Facoltativo fino alla pubblicazione. Al salvataggio il nome diventa definitivo e unico tra persone e organizzazioni. Inizia con una lettera e usa da 3 a 24 lettere minuscole, numeri o trattini bassi.',
    optional: 'Categorie (facoltative)', kinds: 'Scegli una o più categorie', logo: 'Logo · PNG o JPEG, massimo 128 KiB · 2048 × 2048 px', remove: 'Rimuovi il logo attuale',
    publish: 'Pubblica il profilo', visible: 'Per pubblicare serve un nome utente. Il nome dell’organizzazione e i dati qui sopra saranno visibili a tutti. Per oscurare il profilo, deseleziona questa opzione e salva.',
    save: 'Salva profilo', verification: 'Verifica', pending: 'In esame', rejected: 'Richiesta respinta', none: 'Da verificare',
    proof: 'Link pubblico che conferma l’identità dell’organizzazione', private: 'Il link serve solo per la verifica e non comparirà sul profilo pubblico.',
    request: 'Richiedi verifica', revoke: 'Le modifiche all’identità o alla proprietà dell’organizzazione possono comportare la revoca della verifica.',
    availability: 'Pubblica e salva il profilo prima di richiedere la verifica.',
  },
  fr: {
    apps: 'Gérer mes applications connectées', open: 'Voir le profil public', username: 'Nom d’utilisateur',
    solo: 'Artistes et créateurs peuvent gérer une organisation en solo et inviter d’autres personnes plus tard. Les contenus restent privés jusqu’à ce que vous décidiez de les partager.',
    claim: 'Facultatif avant publication. Le nom enregistré est définitif et unique parmi les comptes personnels et les organisations. Utilisez 3 à 24 lettres minuscules, chiffres ou traits de soulignement, en commençant par une lettre.',
    optional: 'Catégories (facultatives)', kinds: 'Sélectionnez une ou plusieurs catégories', logo: 'Logo · PNG ou JPEG, 128 Kio maximum · 2048 × 2048 px', remove: 'Supprimer le logo actuel',
    publish: 'Publier le profil', visible: 'La publication nécessite un nom d’utilisateur. Le nom de l’organisation et les champs ci-dessus seront visibles par tous. Pour retirer le profil, décochez cette case et enregistrez.',
    save: 'Enregistrer le profil', verification: 'Vérification', pending: 'En cours d’examen', rejected: 'Demande refusée', none: 'Non vérifiée',
    proof: 'Lien public confirmant l’identité de l’organisation', private: 'Ce lien sert uniquement à la vérification et ne figurera pas sur le profil public.',
    request: 'Demander la vérification', revoke: 'Un changement d’identité ou de propriétaire peut entraîner la révocation de la vérification.',
    availability: 'Publiez et enregistrez le profil avant de demander la vérification.',
  },
  es: {
    apps: 'Gestionar mis aplicaciones conectadas', open: 'Ver perfil público', username: 'Nombre de usuario',
    solo: 'Los artistas y creadores pueden gestionar una organización por su cuenta e invitar a otras personas más adelante. Los contenidos siguen siendo privados hasta que decidas compartirlos.',
    claim: 'Opcional hasta la publicación. Al guardar el nombre queda reservado de manera permanente para personas y organizaciones. Usa entre 3 y 24 letras minúsculas, dígitos o guiones bajos, empezando por una letra.',
    optional: 'Categorías (opcionales)', kinds: 'Elige una o más categorías', logo: 'Logotipo · PNG o JPEG, máximo 128 KiB · 2048 × 2048 px', remove: 'Quitar el logotipo actual',
    publish: 'Publicar perfil', visible: 'Para publicar necesitas un nombre de usuario. Todo el mundo podrá ver el nombre de la organización y los datos anteriores. Para retirar el perfil, desmarca esta opción y guarda los cambios.',
    save: 'Guardar perfil', verification: 'Verificación', pending: 'En revisión', rejected: 'Solicitud rechazada', none: 'Sin verificar',
    proof: 'Enlace público que confirma la identidad de la organización', private: 'Este enlace solo se usa para la verificación y no aparecerá en el perfil público.',
    request: 'Solicitar verificación', revoke: 'La verificación puede revocarse si cambia la identidad o la propiedad de la organización.',
    availability: 'Publica y guarda el perfil antes de solicitar la verificación.',
  },
};

function categories(lang, selected) {
  const t = editorLabels[lang];
  const choices = organizationTypes.map(type =>
    `<label><input type="checkbox" name="types" value="${type}"${selected?.includes(type) ? ' checked' : ''}> ${profileLabels(lang).types[type]}</label>`).join('');
  return `<fieldset><legend>${selected ? t.kinds : t.optional}</legend><div class="types">${choices}</div></fieldset>`;
}

function profileSection(group, { lang, form, hidden, button, escape }) {
  const t = editorLabels[lang];
  const labels = profileLabels(lang);
  const p = group.profile ?? {};
  const link = p.published && p.username ?
    `<p><a href="${organizationUrl(p.username, lang)}">${t.open} · @${escape(p.username)}</a></p>` : '';
  if (group.role !== 'owner') return link;

  const id = hidden('group', group.id);
  const logo = profileLogo(p.logo);
  const fields = `${id}${hidden('action', 'saveProfile')}
    <label>${t.username}<input name="username" value="${escape(p.username)}" pattern="@?[a-z][a-z0-9_]{2,23}"
      maxlength="25" autocapitalize="none" autocomplete="off" spellcheck="false"${p.username ? ' readonly' : ''}></label>
    ${p.username ? '' : '<small>' + t.claim + '</small>'}
    ${categories(lang, p.types ?? [])}
    <label>${labels.about}<textarea name="bio" rows="5" maxlength="1000">${escape(p.bio)}</textarea></label>
    <label>${labels.website}<input type="url" name="website" value="${escape(p.website)}" placeholder="https://" pattern="https://.+" maxlength="400" autocomplete="off"></label>
    <label>${labels.email}<input type="email" name="contactEmail" value="${escape(p.contactEmail)}" maxlength="254" autocomplete="off"></label>
    ${logo ? `<img alt="" src="${logo}" width="88" height="88"><label><input type="checkbox" name="removeLogo" value="yes"> ${t.remove}</label>` : ''}
    <label>${t.logo}<input type="file" name="logo" accept="image/png,image/jpeg"></label>
    <label><input type="checkbox" name="published" value="yes"${p.published ? ' checked' : ''}> ${t.publish}</label>
    <small>${t.visible}</small>
    <button class="dt-action" type="submit">${t.save}</button>`;
  const status = p.verification ?? 'none';
  const request = p.published && p.username && (status === 'none' || status === 'rejected') ? form(id +
    `<label>${t.proof}<input type="url" name="proofUrl" placeholder="https://" pattern="https://.+" maxlength="400" autocomplete="off" required></label>
     <small>${t.private}</small>` + button('requestVerification', t.request, 'dt-action secondary'), 'fields') : '';
  const manageLinks = p.username ? '<p><a href="https://account.dottape.dev/links#links-' + escape(p.username) + '">' + linkLabels[lang].title + '</a></p>' : '';
  return `${link}${manageLinks}<details class="org-profile"><summary>${labels.title}</summary>
    ${form(fields, 'fields', true)}
    <h3>${t.verification} · ${status === 'verified' ? labels.verified : t[status]}</h3>
    <p>${t.revoke}</p>${p.published ? request : '<p>' + t.availability + '</p>'}</details>`;
}

export function organizationView({ groups, incoming, invalid }, { lang, form, hidden, button, escape, profile }) {
  const t = organizationLabels[lang];
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' });
  const expiry = item => t.expires + ' ' + date.format(new Date(item.expiresAt));
  const person = (name, username) => escape(name || t.member) + (username ? ' · @' + escape(username) : '');
  const nameInput = value => `<label>${t.name}<input name="name" value="${escape(value)}" maxlength="80" required></label>`;
  const invitations = incoming.map(i => `<div class="row"><div><strong>${escape(i.name)}</strong><br>
    ${t.from} ${person(i.inviter, i.username)} · ${expiry(i)}</div>${form(hidden('invitation', i.id) +
      button('accept', t.accept, 'connect') + button('decline', t.decline, 'plain'), 'actions')}</div>`).join('');

  function section(group) {
    const owner = group.role === 'owner';
    const manager = owner || group.role === 'admin';
    const groupId = hidden('group', group.id);
    const singleOwner = group.members.filter(m => m.role === 'owner').length === 1;
    const members = group.members.map(m => {
      const me = m.id === group.membership;
      const last = singleOwner && m.role === 'owner';
      const target = groupId + hidden('member', m.id);
      const label = person(m.name, m.username);
      const edit = owner && !last ? form(target +
        `<select name="role" aria-label="${t.change} · ${label}">${['member','admin','owner'].map(role =>
          `<option value="${role}"${role === m.role ? ' selected' : ''}>${t[role]}</option>`).join('')}</select>` +
        button('role', t.save, 'connect'), 'actions') : '';
      const remove = !me && (owner || (manager && m.role === 'member'))
        ? form(target + button('remove', t.remove, 'plain', ` aria-label="${t.remove} · ${label}"`)) : '';
      return `<div class="row"><div><strong>${label}${me ? ' (' + t.you + ')' : ''}</strong><br>${t[m.role]}</div>${edit}${remove}</div>`;
    }).join('');
    const pending = group.pending.map(i => `<div class="row"><div>${escape(i.email)}<br>${expiry(i)}</div>${form(
      groupId + hidden('invitation', i.id) + button('cancel', t.cancel, 'plain'))}</div>`).join('');
    const invite = manager ? `<h3>${t.invite}</h3><p>${t.inbox}</p>` +
      form(groupId + `<label>${t.email}<input type="email" name="email" maxlength="254" autocomplete="off" required></label>` +
        button('invite', t.invite), 'fields') + (pending ? `<h3>${t.pending}</h3>${pending}` : '') : '';
    const leave = owner && singleOwner ? `<p>${t.last}</p>`
      : form(groupId + hidden('member', group.membership) + button('leave', t.leave, 'plain'));
    const rename = manager ? form(groupId + nameInput(group.name) + button('rename', t.rename, 'connect'), 'fields') : '';
    const deletion = owner ? form(groupId + `<label><input type="checkbox" name="confirm" value="yes" required> ${t.confirm}</label>` +
      button('delete', t.removeGroup, 'dt-action secondary'), 'fields') : '';
    return `<section class="organization"><h2>${escape(group.name)}</h2>
      ${profileSection(group, { lang, form, hidden, button, escape })}<h3>${t.members} (${group.members.length})</h3>
      ${members}${invite}<details><summary>${t.manage}</summary>${rename}${leave}${deletion}</details></section>`;
  }

  return `<div class="actions"><a href="/">← ${profile}</a>
    <a href="https://developers.dottape.dev/apps/">${editorLabels[lang].apps}</a></div>${invalid ? '<p role="alert">' + t.invalid + '</p>' : ''}
    <p>${t.visibility}</p>${invitations ? '<h2>' + t.invitations + '</h2>' + invitations : ''}
    ${groups.map(section).join('')}<details class="org-profile"${groups.length ? '' : ' open'}><summary>${t.create}</summary>
    <p>${editorLabels[lang].solo}</p>${form(nameInput('') + categories(lang) + button('create', t.create), 'fields')}</details>`;
}
